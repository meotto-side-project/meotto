import { useEffect, useEffectEvent, useRef } from "react";
import { AppState, Linking, Platform, StyleSheet } from "react-native";
import { WebView } from "react-native-webview";
import type {
  ShouldStartLoadRequest,
  WebViewMessageEvent,
  WebViewNavigation,
} from "react-native-webview/lib/WebViewTypes";

import { BRIDGE_MESSAGE_TYPE } from "@/components/features/webview/constants/messages";
import {
  type NotificationPath,
  type StartPath,
  WEB_PATH,
} from "@/components/features/webview/constants/paths";
import { useNotificationOpen } from "@/components/features/webview/hooks/useNotificationOpen";
import {
  parseIncomingBridgeMessage,
  serializeOutgoingBridgeMessage,
  type SocialProvider,
} from "@/components/features/webview/schemas/bridge";
import { shouldResendOnAppStateChange } from "@/components/features/webview/utils/appStateChange";
import { buildNavigationScript } from "@/components/features/webview/utils/notificationNavigation";
import { openIntentUrl } from "@/components/features/webview/utils/openIntentUrl";
import { pickProfileImage } from "@/components/features/webview/utils/pickProfileImage";
import { requestPushToken } from "@/components/features/webview/utils/requestPushToken";
import { requestSocialToken } from "@/components/features/webview/utils/requestSocialToken";
import { isIntentUrl } from "@/components/features/webview/utils/resolveIntentUrl";
import {
  getPathname,
  isSameOrigin,
} from "@/components/features/webview/utils/url";
import WebViewError from "@/components/features/webview/WebViewError/WebViewError";
import WebViewLoading from "@/components/features/webview/WebViewLoading/WebViewLoading";
import {
  clearLoggedIn,
  saveLoggedIn,
  saveOnboardingSeen,
} from "@/lib/storage/flags";

type AppWebViewProps = {
  origin: string;
  startPath: StartPath;
  loggedIn: boolean;
  onboardingSeen: boolean;
  onFirstLoadEnd: () => void;
};

const BLANK_URL = "about:blank";
const INTENT_URL_WHITELIST = "intent://*";

export default function AppWebView({
  origin,
  startPath,
  loggedIn,
  onboardingSeen,
  onFirstLoadEnd,
}: AppWebViewProps) {
  const webViewRef = useRef<WebView<object>>(null);
  const loggedInRef = useRef(loggedIn);
  const onboardingSeenRef = useRef(onboardingSeen);
  const authStateSentRef = useRef(false);
  const firstLoadEndedRef = useRef(false);
  const pickingImageRef = useRef(false);
  const requestingSocialTokenRef = useRef(false);
  const pushTokenSentRef = useRef(false);
  const requestingPushTokenRef = useRef(false);
  const pushTokenQueuedRef = useRef(false);
  const pendingNavigationRef = useRef(false);
  const pushPromptedRef = useRef(false);

  // originWhitelist는 접두사 비교라 "http://a.com.evil"도 통과하므로 origin을 정확히 다시 비교한다.
  // 목록 밖 주소(iOS의 kakaolink:// 등)는 이 함수까지 오지 않고 라이브러리가 바로 시스템에 넘긴다.
  const handleShouldStartLoad = (request: ShouldStartLoadRequest) => {
    if (request.url === BLANK_URL || isSameOrigin(request.url, origin)) {
      return true;
    }
    if (Platform.OS === "android" && isIntentUrl(request.url)) {
      void openIntentUrl(request.url);
      return false;
    }
    Linking.openURL(request.url).catch(() => undefined);
    return false;
  };

  // Next 클라이언트 라우팅(pushState)도 이 콜백으로 들어온다
  // (iOS history shim, Android doUpdateVisitedHistory).
  const handleNavigationStateChange = (navigation: WebViewNavigation) => {
    if (onboardingSeenRef.current || !isSameOrigin(navigation.url, origin)) {
      return;
    }
    if (getPathname(navigation.url) === WEB_PATH.login) {
      onboardingSeenRef.current = true;
      void saveOnboardingSeen();
    }
  };

  // 웹이 연타해도 앨범이 여러 번 열리지 않도록 진행 중인 요청은 무시한다.
  const handlePickProfileImage = async () => {
    if (pickingImageRef.current) {
      return;
    }
    pickingImageRef.current = true;
    try {
      const payload = await pickProfileImage();
      webViewRef.current?.postMessage(
        serializeOutgoingBridgeMessage({
          type: BRIDGE_MESSAGE_TYPE.profileImagePicked,
          payload,
        }),
      );
    } finally {
      pickingImageRef.current = false;
    }
  };

  // 로그인 창이 떠 있는 동안 들어온 요청은 무시한다. 앱은 받은 토큰을 보관하지 않고 웹에 넘기기만 한다.
  const handleRequestSocialToken = async (provider: SocialProvider) => {
    if (requestingSocialTokenRef.current) {
      return;
    }
    requestingSocialTokenRef.current = true;
    try {
      const payload = await requestSocialToken(provider);
      webViewRef.current?.postMessage(
        serializeOutgoingBridgeMessage({
          type: BRIDGE_MESSAGE_TYPE.socialTokenResult,
          payload,
        }),
      );
    } finally {
      requestingSocialTokenRef.current = false;
    }
  };

  // 권한 창이 떠 있는 동안 들어온 요청은 다시 묻지 않는다. prompt가 false면 권한 창 없이 현재 상태로만 응답한다.
  // 새 문서가 로드된 경우(queueIfBusy)는 진행 중인 결과가 이전 문서로 갔을 수 있어, 끝난 뒤 한 번 더 보낸다.
  const sendPushTokenResult = async (
    prompt: boolean,
    queueIfBusy = false,
  ): Promise<void> => {
    if (requestingPushTokenRef.current) {
      if (queueIfBusy) {
        pushTokenQueuedRef.current = true;
      }
      return;
    }
    requestingPushTokenRef.current = true;
    if (prompt) {
      pushPromptedRef.current = true;
    }
    try {
      const payload = await requestPushToken({ prompt });
      webViewRef.current?.postMessage(
        serializeOutgoingBridgeMessage({
          type: BRIDGE_MESSAGE_TYPE.pushTokenResult,
          payload,
        }),
      );
    } finally {
      requestingPushTokenRef.current = false;
      if (pushTokenQueuedRef.current) {
        pushTokenQueuedRef.current = false;
        void sendPushTokenResult(false);
      }
    }
  };

  // 웹뷰 기반이라 포그라운드로 돌아와도 페이지가 다시 로드되지 않는다. 웹이 접속 시각을 갱신(C-1)하도록 다시 알린다.
  // C-1은 로그인이 필요한 API라 로그인 전에는 보내지 않는다.
  // 진행 중인 요청의 결과는 복귀 전 상태일 수 있어 끝난 뒤 한 번 더 보낸다.
  const resendPushTokenResult = useEffectEvent(() => {
    void sendPushTokenResult(false, true);
  });

  useEffect(() => {
    let previous = AppState.currentState;
    const subscription = AppState.addEventListener("change", (next) => {
      const resend =
        loggedInRef.current &&
        pushTokenSentRef.current &&
        shouldResendOnAppStateChange(previous, next);
      previous = next;
      if (resend) {
        resendPushTokenResult();
      }
    });
    return () => {
      subscription.remove();
    };
  }, []);

  // 로그인 전 화면에서는 이동할 곳이 로그인 뒤 화면뿐이라 무시한다.
  const handleNotificationOpen = (path: NotificationPath) => {
    if (!loggedInRef.current) {
      return;
    }
    const script = buildNavigationScript(origin, path);
    if (!script) {
      return;
    }
    // location.assign은 새 문서를 열어 이전에 보낸 메시지가 사라지므로 다음 로드에서 다시 보낸다.
    // 웹이 리다이렉트(예: 세션 만료로 /login)할 수 있어 로드된 주소로는 판단하지 않는다.
    // 스크립트가 실패해 새 문서가 안 열렸다면 다음 정상 로드에서 한 번 더 보낼 뿐이고,
    // AUTH_STATE와 PUSH_TOKEN_RESULT는 중복돼도 무해하다(C-1은 멱등).
    pendingNavigationRef.current = true;
    webViewRef.current?.injectJavaScript(script);
  };

  useNotificationOpen(handleNotificationOpen, startPath);

  const handleMessage = (event: WebViewMessageEvent) => {
    if (!isSameOrigin(event.nativeEvent.url, origin)) {
      return;
    }
    const message = parseIncomingBridgeMessage(event.nativeEvent.data);
    if (!message) {
      return;
    }
    switch (message.type) {
      case BRIDGE_MESSAGE_TYPE.authLoginSuccess:
        loggedInRef.current = true;
        void saveLoggedIn();
        // 웹은 로그인 뒤 페이지를 새로 로드하지 않고 클라이언트 라우팅으로 넘어가, 로그인 전 화면에서 받은 결과를 놓쳤을 수 있다.
        void sendPushTokenResult(false, true);
        break;
      case BRIDGE_MESSAGE_TYPE.authLogout:
        loggedInRef.current = false;
        void clearLoggedIn();
        break;
      // 웹은 하이드레이션 뒤에 구독을 시작해 onLoad 직후 보낸 결과를 놓칠 수 있어, 준비되면 이 메시지로 다시 받는다.
      case BRIDGE_MESSAGE_TYPE.requestPushToken:
        void sendPushTokenResult(false, true);
        break;
      case BRIDGE_MESSAGE_TYPE.pickProfileImage:
        void handlePickProfileImage();
        break;
      case BRIDGE_MESSAGE_TYPE.requestSocialToken:
        void handleRequestSocialToken(message.payload.provider);
        break;
    }
  };

  // iOS는 pushState에도 onLoad/onLoadEnd가 불려서 둘 다 한 번만 실행한다.
  const handleLoad = () => {
    const openedByNavigation = pendingNavigationRef.current;
    pendingNavigationRef.current = false;
    if (authStateSentRef.current && !openedByNavigation) {
      return;
    }
    authStateSentRef.current = true;
    webViewRef.current?.postMessage(
      serializeOutgoingBridgeMessage({
        type: BRIDGE_MESSAGE_TYPE.authState,
        payload: { loggedIn: loggedInRef.current },
      }),
    );
    pushTokenSentRef.current = true;
    // 권한 창은 이번 실행에서 한 번만 띄운다. 이동 여부와 묶으면 이동 기록이 남았을 때 첫 권한 창을 건너뛸 수 있다.
    void sendPushTokenResult(!pushPromptedRef.current, true);
  };

  // 안드로이드는 로드가 실패해도 onError보다 onLoad를 먼저 불러 AUTH_STATE와 PUSH_TOKEN_RESULT가 실패 페이지로 나간다.
  // 다음 성공 로드에서 다시 한 번 보내도록 전송 기록을 되돌린다.
  const handleError = () => {
    authStateSentRef.current = false;
    pushTokenSentRef.current = false;
  };

  // 실패해도 onLoadEnd가 불리므로 스플래시는 그대로 한 번 숨겨진다.
  const handleLoadEnd = () => {
    if (firstLoadEndedRef.current) {
      return;
    }
    firstLoadEndedRef.current = true;
    onFirstLoadEnd();
  };

  // reload는 라이브러리 상태를 LOADING으로 바꾸고, 다시 실패하면 renderError가 다시 그려진다.
  const handleRetry = () => {
    webViewRef.current?.reload();
  };

  const renderError = () => <WebViewError onRetry={handleRetry} />;

  const renderLoading = () => <WebViewLoading />;

  return (
    // 기본 제네릭(undefined)이면 TS 6에서 props가 never가 된다.
    <WebView<object>
      ref={webViewRef}
      style={styles.webView}
      source={{ uri: `${origin}${startPath}` }}
      // intent:// 를 목록에 넣지 않으면 라이브러리가 Linking.openURL로 바로 열어 안드로이드에서 실패하고
      // handleShouldStartLoad의 openIntentUrl 분기에 닿지 않는다.
      originWhitelist={[origin, INTENT_URL_WHITELIST]}
      onShouldStartLoadWithRequest={handleShouldStartLoad}
      onNavigationStateChange={handleNavigationStateChange}
      onMessage={handleMessage}
      onLoad={handleLoad}
      onLoadEnd={handleLoadEnd}
      onError={handleError}
      renderError={renderError}
      renderLoading={renderLoading}
      sharedCookiesEnabled
      thirdPartyCookiesEnabled
      webviewDebuggingEnabled={__DEV__}
    />
  );
}

const styles = StyleSheet.create({
  webView: {
    flex: 1,
  },
});
