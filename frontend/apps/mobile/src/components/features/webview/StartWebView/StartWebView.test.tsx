import { render, screen } from "@testing-library/react-native";

import type { NotificationPath } from "@/components/features/webview/constants/paths";
import StartWebView from "@/components/features/webview/StartWebView/StartWebView";
import type { StartFlags } from "@/lib/storage/flags";

let mockFlags: StartFlags | null = null;
let mockInitialNotification:
  { ready: false } | { ready: true; path: NotificationPath | null } = {
  ready: false,
};

jest.mock("@/components/features/webview/hooks/useStartFlags", () => ({
  useStartFlags: () => mockFlags,
}));

jest.mock(
  "@/components/features/webview/hooks/useInitialNotificationPath",
  () => ({
    useInitialNotificationPath: () => mockInitialNotification,
  }),
);

jest.mock("@/lib/config/env", () => ({
  webOrigin: "https://meotto.io.kr",
}));

jest.mock("expo-splash-screen", () => ({ hide: jest.fn() }));

jest.mock("@/components/features/webview/AppWebView/AppWebView", () => {
  const { Text } = jest.requireActual("react-native");
  return function MockAppWebView({ startPath }: { startPath: string }) {
    return <Text testID="app-webview">{startPath}</Text>;
  };
});

async function renderedStartPath() {
  await render(<StartWebView />);
  return screen.queryByTestId("app-webview")?.props.children ?? null;
}

beforeEach(() => {
  mockFlags = { loggedIn: true, onboardingSeen: true };
  mockInitialNotification = { ready: false };
});

describe("StartWebView 시작 경로", () => {
  it("알림 경로를 읽는 동안은 웹뷰를 그리지 않는다", async () => {
    await expect(renderedStartPath()).resolves.toBeNull();
  });

  it("로그인 상태에서 알림으로 켜졌으면 알림 경로로 시작한다", async () => {
    mockInitialNotification = { ready: true, path: "/new-letters?stampId=4" };

    await expect(renderedStartPath()).resolves.toBe("/new-letters?stampId=4");
  });

  it("알림 경로가 없으면 기본 경로로 시작한다", async () => {
    mockInitialNotification = { ready: true, path: null };

    await expect(renderedStartPath()).resolves.toBe("/");
  });

  it("로그아웃 상태면 알림 경로가 있어도 기본 경로로 시작한다", async () => {
    mockFlags = { loggedIn: false, onboardingSeen: true };
    mockInitialNotification = { ready: true, path: "/new-letters?stampId=4" };

    await expect(renderedStartPath()).resolves.toBe("/login");
  });
});
