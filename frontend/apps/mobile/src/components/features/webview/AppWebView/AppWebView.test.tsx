import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AppState, type AppStateStatus } from "react-native";

import AppWebView from "@/components/features/webview/AppWebView/AppWebView";
import type { NotificationPath } from "@/components/features/webview/constants/paths";
import type { PushTokenResultPayload } from "@/components/features/webview/schemas/bridge";

const ORIGIN = "https://meotto.io.kr";

const mockPostMessage = jest.fn<void, [string]>();
const mockInjectJavaScript = jest.fn<void, [string]>();
const mockRequestPushToken = jest.fn<
  Promise<PushTokenResultPayload>,
  [{ prompt: boolean }]
>();
let mockNotificationOpen: ((path: NotificationPath) => void) | null = null;

jest.mock("react-native-webview", () => {
  const { useImperativeHandle } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  function MockWebView({
    ref,
    ...props
  }: {
    ref: unknown;
    [key: string]: unknown;
  }) {
    useImperativeHandle(ref, () => ({
      postMessage: mockPostMessage,
      injectJavaScript: mockInjectJavaScript,
      reload: jest.fn(),
    }));
    return <View testID="webview" {...props} />;
  }
  return { WebView: MockWebView };
});

jest.mock("@/components/features/webview/utils/requestPushToken", () => ({
  requestPushToken: (options: { prompt: boolean }) =>
    mockRequestPushToken(options),
}));

jest.mock("@/components/features/webview/hooks/useNotificationOpen", () => ({
  useNotificationOpen: (onOpen: (path: NotificationPath) => void) => {
    mockNotificationOpen = onOpen;
  },
}));

jest.mock("@/components/features/webview/utils/requestSocialToken", () => ({
  requestSocialToken: jest.fn(),
}));
jest.mock("@/components/features/webview/utils/pickProfileImage", () => ({
  pickProfileImage: jest.fn(),
}));
jest.mock("@/components/features/webview/utils/openIntentUrl", () => ({
  openIntentUrl: jest.fn(),
}));
jest.mock("@/lib/storage/flags", () => ({
  saveLoggedIn: jest.fn(),
  clearLoggedIn: jest.fn(),
  saveOnboardingSeen: jest.fn(),
}));

let appStateListener: ((state: AppStateStatus) => void) | null = null;

beforeEach(() => {
  jest.clearAllMocks();
  mockNotificationOpen = null;
  appStateListener = null;
  mockRequestPushToken.mockResolvedValue({ status: "granted", token: "t" });
  jest.spyOn(AppState, "addEventListener").mockImplementation((_, listener) => {
    appStateListener = listener;
    return { remove: jest.fn() };
  });
});

async function renderWebView(loggedIn = true) {
  await render(
    <AppWebView
      origin={ORIGIN}
      startPath="/"
      loggedIn={loggedIn}
      onboardingSeen
      onFirstLoadEnd={jest.fn()}
    />,
  );
  return screen.getByTestId("webview");
}

async function changeAppState(state: AppStateStatus) {
  await act(async () => {
    appStateListener?.(state);
  });
}

// 실제 웹뷰처럼 로드된 주소를 담아 onLoad를 부른다.
async function load(
  webView: ReturnType<typeof screen.getByTestId>,
  path = "/",
) {
  await fireEvent(webView, "load", {
    nativeEvent: { url: `${ORIGIN}${path}` },
  });
}

function sentMessages() {
  return mockPostMessage.mock.calls.map(([data]) => JSON.parse(data));
}

const PUSH_GRANTED = {
  type: "PUSH_TOKEN_RESULT",
  payload: { status: "granted", token: "t" },
};

describe("AppWebView 푸시 토큰 전송", () => {
  it("첫 로드에 AUTH_STATE와 PUSH_TOKEN_RESULT를 보내고 권한 창을 허용한다", async () => {
    const webView = await renderWebView();

    await load(webView);

    expect(mockRequestPushToken).toHaveBeenCalledWith({ prompt: true });
    expect(sentMessages()).toEqual([
      { type: "AUTH_STATE", payload: { loggedIn: true } },
      PUSH_GRANTED,
    ]);
  });

  it("iOS pushState로 load가 다시 불려도 한 번만 보낸다", async () => {
    const webView = await renderWebView();

    await load(webView);
    await load(webView);

    expect(mockRequestPushToken).toHaveBeenCalledTimes(1);
    expect(sentMessages()).toHaveLength(2);
  });

  it("로드 실패 뒤 다음 로드에서 다시 보낸다", async () => {
    const webView = await renderWebView();

    await load(webView);
    await fireEvent(webView, "error");
    await load(webView);

    expect(mockRequestPushToken).toHaveBeenCalledTimes(2);
    // 권한 창은 첫 로드에서 이미 띄웠으므로 다시 띄우지 않는다.
    expect(mockRequestPushToken).toHaveBeenNthCalledWith(2, { prompt: false });
    expect(sentMessages()).toEqual([
      { type: "AUTH_STATE", payload: { loggedIn: true } },
      PUSH_GRANTED,
      { type: "AUTH_STATE", payload: { loggedIn: true } },
      PUSH_GRANTED,
    ]);
  });

  it("background에서 돌아오면 권한 창 없이 다시 보낸다", async () => {
    const webView = await renderWebView();
    await load(webView);
    mockPostMessage.mockClear();
    mockRequestPushToken.mockResolvedValue({ status: "denied" });

    await changeAppState("background");
    await changeAppState("active");

    expect(mockRequestPushToken).toHaveBeenLastCalledWith({ prompt: false });
    expect(sentMessages()).toEqual([
      { type: "PUSH_TOKEN_RESULT", payload: { status: "denied" } },
    ]);
  });

  it("요청이 진행 중일 때 복귀하면 끝난 뒤 권한 창 없이 한 번 더 보낸다", async () => {
    let resolveFirst: (payload: PushTokenResultPayload) => void = () => {};
    mockRequestPushToken.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
    );
    const webView = await renderWebView();
    await load(webView);

    await changeAppState("background");
    await changeAppState("active");
    expect(mockRequestPushToken).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFirst({ status: "denied" });
    });

    expect(mockRequestPushToken).toHaveBeenCalledTimes(2);
    expect(mockRequestPushToken).toHaveBeenLastCalledWith({ prompt: false });
    expect(sentMessages()).toEqual([
      { type: "AUTH_STATE", payload: { loggedIn: true } },
      { type: "PUSH_TOKEN_RESULT", payload: { status: "denied" } },
      PUSH_GRANTED,
    ]);
  });

  it("권한 창이 만든 inactive → active에는 보내지 않는다", async () => {
    const webView = await renderWebView();
    await load(webView);
    mockPostMessage.mockClear();

    await changeAppState("inactive");
    await changeAppState("active");

    expect(mockRequestPushToken).toHaveBeenCalledTimes(1);
    expect(mockPostMessage).not.toHaveBeenCalled();
  });

  it("첫 로드 전에는 복귀해도 보내지 않는다", async () => {
    await renderWebView();

    await changeAppState("background");
    await changeAppState("active");

    expect(mockRequestPushToken).not.toHaveBeenCalled();
    expect(mockPostMessage).not.toHaveBeenCalled();
  });
});

describe("AppWebView 알림 탭 이동", () => {
  it("로그인 상태면 알림 경로로 웹뷰를 이동한다", async () => {
    await renderWebView(true);

    await act(async () => {
      mockNotificationOpen?.("/new-letters?stampId=9");
    });

    expect(mockInjectJavaScript).toHaveBeenCalledWith(
      'window.location.assign("https://meotto.io.kr/new-letters?stampId=9");true;',
    );
  });

  it("로그인 전이면 이동하지 않는다", async () => {
    await renderWebView(false);

    await act(async () => {
      mockNotificationOpen?.("/");
    });

    expect(mockNotificationOpen).not.toBeNull();
    expect(mockInjectJavaScript).not.toHaveBeenCalled();
  });
});

describe("AppWebView 알림 탭 이동 후 다시 전송", () => {
  async function tapNotification(path: NotificationPath) {
    await act(async () => {
      mockNotificationOpen?.(path);
    });
  }

  it("이동한 새 문서의 로드에 AUTH_STATE와 PUSH_TOKEN_RESULT를 권한 창 없이 다시 보낸다", async () => {
    const webView = await renderWebView();
    await load(webView);
    mockPostMessage.mockClear();

    await tapNotification("/new-letters?stampId=9");
    await load(webView, "/new-letters?stampId=9");

    expect(mockRequestPushToken).toHaveBeenCalledTimes(2);
    expect(mockRequestPushToken).toHaveBeenLastCalledWith({ prompt: false });
    expect(sentMessages()).toEqual([
      { type: "AUTH_STATE", payload: { loggedIn: true } },
      PUSH_GRANTED,
    ]);
  });

  it("이동 뒤 새 문서 로드 전에 복귀해 이전 문서로 보냈어도 새 문서 로드에서 다시 보낸다", async () => {
    const webView = await renderWebView();
    await load(webView);
    mockPostMessage.mockClear();

    await tapNotification("/new-letters?stampId=9");
    await changeAppState("background");
    await changeAppState("active");

    expect(mockRequestPushToken).toHaveBeenCalledTimes(2);
    expect(sentMessages()).toEqual([PUSH_GRANTED]);

    await load(webView, "/new-letters?stampId=9");

    expect(mockRequestPushToken).toHaveBeenCalledTimes(3);
    expect(mockRequestPushToken).toHaveBeenLastCalledWith({ prompt: false });
    expect(sentMessages()).toEqual([
      PUSH_GRANTED,
      { type: "AUTH_STATE", payload: { loggedIn: true } },
      PUSH_GRANTED,
    ]);
  });

  it("이동 뒤 로드가 거듭 불려도(iOS pushState) 한 번만 다시 보낸다", async () => {
    const webView = await renderWebView();
    await load(webView);

    await tapNotification("/new-letters?stampId=9");
    await load(webView, "/new-letters?stampId=9");
    await load(webView, "/new-letters?stampId=9");

    expect(mockRequestPushToken).toHaveBeenCalledTimes(2);
  });

  it("탭 뒤 웹이 다른 주소로 리다이렉트해도 새 문서에 두 메시지를 권한 창 없이 다시 보낸다", async () => {
    const webView = await renderWebView();
    await load(webView);
    mockPostMessage.mockClear();

    await tapNotification("/new-letters?stampId=9");
    await load(webView, "/login");

    expect(mockRequestPushToken).toHaveBeenCalledTimes(2);
    expect(mockRequestPushToken).toHaveBeenLastCalledWith({ prompt: false });
    expect(sentMessages()).toEqual([
      { type: "AUTH_STATE", payload: { loggedIn: true } },
      PUSH_GRANTED,
    ]);
  });

  it("첫 로드 전에 탭이 와서 이동 기록이 남아도 첫 로드는 권한 창을 허용하고 한 번만 보낸다", async () => {
    const webView = await renderWebView();

    await tapNotification("/new-letters?stampId=9");
    await load(webView, "/");
    await load(webView, "/");

    expect(mockRequestPushToken).toHaveBeenCalledTimes(1);
    expect(mockRequestPushToken).toHaveBeenLastCalledWith({ prompt: true });
    expect(sentMessages()).toEqual([
      { type: "AUTH_STATE", payload: { loggedIn: true } },
      PUSH_GRANTED,
    ]);
  });

  it("첫 요청이 진행 중일 때 이동해도 새 문서에 결과를 한 번 더 보낸다", async () => {
    let resolveFirst: (payload: PushTokenResultPayload) => void = () => {};
    mockRequestPushToken.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
    );
    const webView = await renderWebView();
    await load(webView);

    await tapNotification("/new-letters?stampId=9");
    await load(webView, "/new-letters?stampId=9");

    expect(mockRequestPushToken).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFirst({ status: "denied" });
    });

    expect(mockRequestPushToken).toHaveBeenCalledTimes(2);
    expect(mockRequestPushToken).toHaveBeenLastCalledWith({ prompt: false });
    expect(sentMessages()).toEqual([
      { type: "AUTH_STATE", payload: { loggedIn: true } },
      { type: "AUTH_STATE", payload: { loggedIn: true } },
      { type: "PUSH_TOKEN_RESULT", payload: { status: "denied" } },
      PUSH_GRANTED,
    ]);
  });
});

describe("AppWebView 로그인 상태에 따른 재전송", () => {
  async function sendWebMessage(
    webView: ReturnType<typeof screen.getByTestId>,
    type: string,
  ) {
    await fireEvent(webView, "message", {
      nativeEvent: { url: `${ORIGIN}/login`, data: JSON.stringify({ type }) },
    });
  }

  it("로그인 성공 메시지를 받으면 권한 창 없이 PUSH_TOKEN_RESULT를 다시 보낸다", async () => {
    const webView = await renderWebView(false);
    await load(webView);
    mockPostMessage.mockClear();

    await sendWebMessage(webView, "AUTH_LOGIN_SUCCESS");

    expect(mockRequestPushToken).toHaveBeenCalledTimes(2);
    expect(mockRequestPushToken).toHaveBeenLastCalledWith({ prompt: false });
    expect(sentMessages()).toEqual([PUSH_GRANTED]);
  });

  it("첫 요청이 진행 중일 때 로그인해도 끝난 뒤 한 번 더 보낸다", async () => {
    let resolveFirst: (payload: PushTokenResultPayload) => void = () => {};
    mockRequestPushToken.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
    );
    const webView = await renderWebView(false);
    await load(webView);

    await sendWebMessage(webView, "AUTH_LOGIN_SUCCESS");
    expect(mockRequestPushToken).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFirst({ status: "denied" });
    });

    expect(mockRequestPushToken).toHaveBeenCalledTimes(2);
    expect(mockRequestPushToken).toHaveBeenLastCalledWith({ prompt: false });
    expect(sentMessages()).toEqual([
      { type: "AUTH_STATE", payload: { loggedIn: false } },
      { type: "PUSH_TOKEN_RESULT", payload: { status: "denied" } },
      PUSH_GRANTED,
    ]);
  });

  it("웹이 REQUEST_PUSH_TOKEN을 보내면 권한 창 없이 PUSH_TOKEN_RESULT를 다시 보낸다", async () => {
    const webView = await renderWebView(true);
    await load(webView);
    mockPostMessage.mockClear();

    await sendWebMessage(webView, "REQUEST_PUSH_TOKEN");

    expect(mockRequestPushToken).toHaveBeenCalledTimes(2);
    expect(mockRequestPushToken).toHaveBeenLastCalledWith({ prompt: false });
    expect(sentMessages()).toEqual([PUSH_GRANTED]);
  });

  it("첫 요청이 진행 중일 때 REQUEST_PUSH_TOKEN이 와도 끝난 뒤 한 번 더 보낸다", async () => {
    let resolveFirst: (payload: PushTokenResultPayload) => void = () => {};
    mockRequestPushToken.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
    );
    const webView = await renderWebView(true);
    await load(webView);

    await sendWebMessage(webView, "REQUEST_PUSH_TOKEN");
    expect(mockRequestPushToken).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFirst({ status: "denied" });
    });

    expect(mockRequestPushToken).toHaveBeenCalledTimes(2);
    expect(mockRequestPushToken).toHaveBeenLastCalledWith({ prompt: false });
    expect(sentMessages()).toEqual([
      { type: "AUTH_STATE", payload: { loggedIn: true } },
      { type: "PUSH_TOKEN_RESULT", payload: { status: "denied" } },
      PUSH_GRANTED,
    ]);
  });

  it("로그아웃 상태에서는 포그라운드로 돌아와도 보내지 않는다", async () => {
    const webView = await renderWebView(false);
    await load(webView);
    mockPostMessage.mockClear();

    await changeAppState("background");
    await changeAppState("active");

    expect(mockRequestPushToken).toHaveBeenCalledTimes(1);
    expect(mockPostMessage).not.toHaveBeenCalled();
  });

  it("웹에서 로그아웃한 뒤 돌아와도 보내지 않는다", async () => {
    const webView = await renderWebView(true);
    await load(webView);
    await sendWebMessage(webView, "AUTH_LOGOUT");
    mockPostMessage.mockClear();

    await changeAppState("background");
    await changeAppState("active");

    expect(mockRequestPushToken).toHaveBeenCalledTimes(1);
    expect(mockPostMessage).not.toHaveBeenCalled();
  });

  it("로그인 상태에서 포그라운드로 돌아오면 보낸다", async () => {
    const webView = await renderWebView(true);
    await load(webView);
    mockPostMessage.mockClear();

    await changeAppState("background");
    await changeAppState("active");

    expect(mockRequestPushToken).toHaveBeenCalledTimes(2);
    expect(mockRequestPushToken).toHaveBeenLastCalledWith({ prompt: false });
    expect(sentMessages()).toEqual([PUSH_GRANTED]);
  });
});
