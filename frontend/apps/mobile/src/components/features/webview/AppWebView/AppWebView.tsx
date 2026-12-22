import { useRef } from "react";
import { Linking, Platform, StyleSheet } from "react-native";
import { WebView } from "react-native-webview";
import type {
  ShouldStartLoadRequest,
  WebViewMessageEvent,
  WebViewNavigation,
} from "react-native-webview/lib/WebViewTypes";

import { BRIDGE_MESSAGE_TYPE } from "@/components/features/webview/constants/messages";
import {
  WEB_PATH,
  type WebPath,
} from "@/components/features/webview/constants/paths";
import {
  parseIncomingBridgeMessage,
  serializeOutgoingBridgeMessage,
  type SocialProvider,
} from "@/components/features/webview/schemas/bridge";
import { openIntentUrl } from "@/components/features/webview/utils/openIntentUrl";
import { pickProfileImage } from "@/components/features/webview/utils/pickProfileImage";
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
  startPath: WebPath;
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
        break;
      case BRIDGE_MESSAGE_TYPE.authLogout:
        loggedInRef.current = false;
        void clearLoggedIn();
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
    if (authStateSentRef.current) {
      return;
    }
    authStateSentRef.current = true;
    webViewRef.current?.postMessage(
      serializeOutgoingBridgeMessage({
        type: BRIDGE_MESSAGE_TYPE.authState,
        payload: { loggedIn: loggedInRef.current },
      }),
    );
  };

  // 안드로이드는 로드가 실패해도 onError보다 onLoad를 먼저 불러 AUTH_STATE가 실패 페이지로 나간다.
  // 다음 성공 로드에서 다시 한 번 보내도록 전송 기록을 되돌린다.
  const handleError = () => {
    authStateSentRef.current = false;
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
