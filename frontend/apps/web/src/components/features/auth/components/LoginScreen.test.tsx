import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { navigateTo } from "@/lib/helpers/navigateTo";
import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { AUTH_ENDPOINTS } from "../constants/url";
import LoginScreen from "./LoginScreen";

const replace = vi.fn();

vi.mock("@/lib/helpers/navigateTo", () => ({ navigateTo: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

const ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36";
const IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";

const LOGIN_FAILED = "로그인에 실패했어요. 다시 시도해 주세요.";

const kakaoButton = () =>
  screen.getByRole("button", { name: "카카오톡으로 시작하기" });
const appleButton = () =>
  screen.getByRole("button", { name: "Apple로 시작하기" });
const naverButton = () =>
  screen.getByRole("button", { name: "네이버로 시작하기" });

const renderScreen = (authError?: string) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { mutations: { retry: false } } })
      }
    >
      <LoginScreen authError={authError} />
    </QueryClientProvider>,
  );

const enterApp = () => {
  const postMessage = vi.fn();
  window.ReactNativeWebView = { postMessage };
  return postMessage;
};

const socialTokenRequest = (provider: "kakao" | "apple" | "naver") =>
  JSON.stringify({ type: "REQUEST_SOCIAL_TOKEN", payload: { provider } });

const sendTokenResult = (payload: Record<string, string>) =>
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: JSON.stringify({ type: "SOCIAL_TOKEN_RESULT", payload }),
      }),
    );
  });

beforeEach(() => {
  replace.mockClear();
  vi.mocked(navigateTo).mockClear();
});

afterEach(() => {
  delete window.ReactNativeWebView;
  vi.restoreAllMocks();
});

test("앱 밖에서는 카카오·네이버 버튼만 보여준다", () => {
  renderScreen();

  expect(kakaoButton()).toBeEnabled();
  expect(naverButton()).toBeEnabled();
  expect(
    screen.queryByRole("button", { name: "Apple로 시작하기" }),
  ).not.toBeInTheDocument();
});

test("iOS 앱에서는 3개 소셜 로그인 버튼을 보여준다", () => {
  enterApp();
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(IOS_UA);
  renderScreen();

  expect(kakaoButton()).toBeEnabled();
  expect(naverButton()).toBeEnabled();
  expect(appleButton()).toBeEnabled();
});

test("카카오 버튼을 누르면 앱에 토큰을 요청하고, 받은 토큰으로 로그인해 홈으로 이동한다", async () => {
  const user = userEvent.setup();
  const postMessage = enterApp();
  let requestBody: unknown;
  server.use(
    http.post(apiUrl(AUTH_ENDPOINTS.kakaoLogin), async ({ request }) => {
      requestBody = await request.json();
      return HttpResponse.json({ needsProfileSetup: false, memberId: 1 });
    }),
  );
  renderScreen();

  await user.click(kakaoButton());

  expect(postMessage).toHaveBeenCalledWith(socialTokenRequest("kakao"));
  sendTokenResult({
    provider: "kakao",
    status: "success",
    token: "kakao-token",
  });

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(requestBody).toEqual({ accessToken: "kakao-token" });
  expect(postMessage).toHaveBeenCalledWith(
    JSON.stringify({ type: "AUTH_LOGIN_SUCCESS" }),
  );
});

test("Apple 버튼을 누르면 받은 identityToken으로 로그인해 홈으로 이동한다", async () => {
  const user = userEvent.setup();
  const postMessage = enterApp();
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(IOS_UA);
  let requestBody: unknown;
  server.use(
    http.post(apiUrl(AUTH_ENDPOINTS.appleLogin), async ({ request }) => {
      requestBody = await request.json();
      return HttpResponse.json({ needsProfileSetup: false, memberId: 1 });
    }),
  );
  renderScreen();

  await user.click(appleButton());

  expect(postMessage).toHaveBeenCalledWith(socialTokenRequest("apple"));
  sendTokenResult({
    provider: "apple",
    status: "success",
    token: "apple-identity-token",
  });

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(requestBody).toEqual({ identityToken: "apple-identity-token" });
});

test("네이버 버튼을 누르면 앱에 토큰을 요청하고, 받은 액세스 토큰으로 로그인해 홈으로 이동한다", async () => {
  const user = userEvent.setup();
  const postMessage = enterApp();
  let requestBody: unknown;
  server.use(
    http.post(apiUrl(AUTH_ENDPOINTS.naverLogin), async ({ request }) => {
      requestBody = await request.json();
      return HttpResponse.json({ needsProfileSetup: false, memberId: 1 });
    }),
  );
  renderScreen();

  await user.click(naverButton());

  expect(postMessage).toHaveBeenCalledWith(socialTokenRequest("naver"));
  sendTokenResult({
    provider: "naver",
    status: "success",
    token: "naver-token",
  });

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(requestBody).toEqual({ accessToken: "naver-token" });
  expect(postMessage).toHaveBeenCalledWith(
    JSON.stringify({ type: "AUTH_LOGIN_SUCCESS" }),
  );
});

test("네이버 C-1 로그인이 INVALID_NAVER_TOKEN으로 실패하면 실패 문구를 보여주고 이동하지 않는다", async () => {
  const user = userEvent.setup();
  enterApp();
  renderScreen();

  await user.click(naverButton());
  sendTokenResult({ provider: "naver", status: "success", token: "" });

  expect(await screen.findByRole("alert")).toHaveTextContent(LOGIN_FAILED);
  expect(replace).not.toHaveBeenCalled();
  expect(naverButton()).toBeEnabled();
});

test("네이버 로그인을 취소하면 안내 없이 버튼이 다시 켜진다", async () => {
  const user = userEvent.setup();
  enterApp();
  renderScreen();

  await user.click(naverButton());
  expect(naverButton()).toBeDisabled();
  expect(kakaoButton()).toBeDisabled();
  sendTokenResult({ provider: "naver", status: "cancelled" });

  await waitFor(() => expect(naverButton()).toBeEnabled());
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});

test("신규 회원이면 프로필 입력으로 이동한다", async () => {
  const user = userEvent.setup();
  enterApp();
  server.use(
    http.post(apiUrl(AUTH_ENDPOINTS.kakaoLogin), () =>
      HttpResponse.json({ needsProfileSetup: true, memberId: 2 }),
    ),
  );
  renderScreen();

  await user.click(kakaoButton());
  sendTokenResult({ provider: "kakao", status: "success", token: "t" });

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/signup"));
});

test("C-1 로그인에 실패하면 실패 문구를 보여주고 이동하지 않는다", async () => {
  const user = userEvent.setup();
  enterApp();
  server.use(
    http.post(apiUrl(AUTH_ENDPOINTS.kakaoLogin), () =>
      HttpResponse.json(
        { name: "INVALID_KAKAO_TOKEN", message: "유효하지 않은 토큰" },
        { status: 401 },
      ),
    ),
  );
  renderScreen();

  await user.click(kakaoButton());
  sendTokenResult({ provider: "kakao", status: "success", token: "t" });

  expect(await screen.findByRole("alert")).toHaveTextContent(LOGIN_FAILED);
  expect(replace).not.toHaveBeenCalled();
  expect(kakaoButton()).toBeEnabled();
});

test("소셜 로그인을 취소하면 안내 없이 버튼이 다시 켜진다", async () => {
  const user = userEvent.setup();
  enterApp();
  renderScreen();

  await user.click(kakaoButton());
  expect(kakaoButton()).toBeDisabled();
  sendTokenResult({ provider: "kakao", status: "cancelled" });

  await waitFor(() => expect(kakaoButton()).toBeEnabled());
  expect(appleButton()).toBeEnabled();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});

test.each(["error", "unavailable"])(
  "소셜 토큰 결과가 %s이면 실패 문구를 보여주고 C-1을 부르지 않는다",
  async (status) => {
    const user = userEvent.setup();
    enterApp();
    const loginRequest = vi.fn();
    server.use(
      http.post(apiUrl(AUTH_ENDPOINTS.kakaoLogin), () => {
        loginRequest();
        return HttpResponse.json({ needsProfileSetup: false, memberId: 1 });
      }),
    );
    renderScreen();

    await user.click(kakaoButton());
    sendTokenResult({ provider: "kakao", status });

    expect(await screen.findByRole("alert")).toHaveTextContent(LOGIN_FAILED);
    expect(kakaoButton()).toBeEnabled();
    expect(loginRequest).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  },
);

test("결과를 기다리는 동안 버튼이 비활성이고, 연타해도 요청은 한 번만 보낸다", async () => {
  const user = userEvent.setup();
  const postMessage = enterApp();
  renderScreen();

  await user.click(kakaoButton());
  await user.click(kakaoButton());
  await user.click(appleButton());
  await user.click(naverButton());

  expect(kakaoButton()).toBeDisabled();
  expect(appleButton()).toBeDisabled();
  expect(naverButton()).toBeDisabled();
  expect(postMessage).toHaveBeenCalledOnce();
  expect(postMessage).toHaveBeenCalledWith(socialTokenRequest("kakao"));
});

test("다른 provider의 결과는 무시하고 계속 기다린다", async () => {
  const user = userEvent.setup();
  enterApp();
  renderScreen();

  await user.click(kakaoButton());
  sendTokenResult({ provider: "apple", status: "cancelled" });

  expect(kakaoButton()).toBeDisabled();
});

test("C-1 요청 중에도 버튼이 비활성이다", async () => {
  const user = userEvent.setup();
  enterApp();
  const loginStarted = vi.fn();
  let finishLogin: () => void = () => {};
  server.use(
    http.post(
      apiUrl(AUTH_ENDPOINTS.kakaoLogin),
      () =>
        new Promise<Response>((resolve) => {
          finishLogin = () =>
            resolve(
              HttpResponse.json({ needsProfileSetup: false, memberId: 1 }),
            );
          loginStarted();
        }),
    ),
  );
  renderScreen();

  await user.click(kakaoButton());
  sendTokenResult({ provider: "kakao", status: "success", token: "t" });

  await waitFor(() => expect(loginStarted).toHaveBeenCalledOnce());
  expect(kakaoButton()).toBeDisabled();
  expect(appleButton()).toBeDisabled();
  finishLogin();
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
});

test.each([
  ["카카오톡으로 시작하기", kakaoButton, "kakao"],
  ["네이버로 시작하기", naverButton, "naver"],
])(
  "앱 밖에서 %s를 누르면 BE 시작 주소로 이동하고, 이동 전까지 버튼이 비활성이며 연타해도 한 번만 이동한다",
  async (_, getButton, provider) => {
    const user = userEvent.setup();
    renderScreen();

    await user.click(getButton());
    await user.click(getButton());
    await user.click(kakaoButton());
    await user.click(naverButton());

    expect(navigateTo).toHaveBeenCalledOnce();
    expect(navigateTo).toHaveBeenCalledWith(
      `${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/auth/${provider}/authorize`,
    );
    expect(kakaoButton()).toBeDisabled();
    expect(naverButton()).toBeDisabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  },
);

test("앱 안에서는 브라우저 이동 없이 브리지로만 요청한다", async () => {
  const user = userEvent.setup();
  enterApp();
  renderScreen();

  await user.click(kakaoButton());

  expect(navigateTo).not.toHaveBeenCalled();
});

test("error=cancelled로 돌아오면 안내 없이 버튼이 켜져 있다", () => {
  renderScreen("cancelled");

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(kakaoButton()).toBeEnabled();
  expect(naverButton()).toBeEnabled();
});

test("error=failed로 돌아오면 실패 문구를 보여준다", () => {
  renderScreen("failed");

  expect(screen.getByRole("alert")).toHaveTextContent(LOGIN_FAILED);
  expect(kakaoButton()).toBeEnabled();
});

test("error=failed 뒤 다시 누르면 실패 문구를 지우고 이동한다", async () => {
  const user = userEvent.setup();
  renderScreen("failed");

  await user.click(kakaoButton());

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(navigateTo).toHaveBeenCalledOnce();
});

const dispatchPageShow = (persisted: boolean) =>
  act(() => {
    const event = new Event("pageshow");
    Object.defineProperty(event, "persisted", { value: persisted });
    window.dispatchEvent(event);
  });

test("이동 뒤 뒤로가기로 복원되면(pageshow persisted) 버튼이 다시 켜지고 다시 이동할 수 있다", async () => {
  const user = userEvent.setup();
  renderScreen();

  await user.click(kakaoButton());
  expect(kakaoButton()).toBeDisabled();

  dispatchPageShow(true);

  expect(kakaoButton()).toBeEnabled();
  expect(naverButton()).toBeEnabled();
  await user.click(naverButton());
  expect(navigateTo).toHaveBeenCalledTimes(2);
});

test("persisted가 아닌 pageshow는 대기 상태를 풀지 않는다", async () => {
  const user = userEvent.setup();
  renderScreen();

  await user.click(kakaoButton());
  dispatchPageShow(false);

  expect(kakaoButton()).toBeDisabled();
});

test("앱 안에서 브리지 결과를 기다리는 중에는 pageshow persisted로 풀리지 않는다", async () => {
  const user = userEvent.setup();
  enterApp();
  renderScreen();

  await user.click(kakaoButton());
  dispatchPageShow(true);

  expect(kakaoButton()).toBeDisabled();
});

test("알 수 없는 error 값은 무시한다", () => {
  renderScreen("something-else");

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("앱 밖 Android 브라우저에서도 Apple 버튼을 보여주지 않는다", () => {
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(ANDROID_UA);
  renderScreen();

  expect(
    screen.queryByRole("button", { name: "Apple로 시작하기" }),
  ).not.toBeInTheDocument();
});

test("Android 앱에서는 Apple 버튼을 보여주지 않는다", () => {
  enterApp();
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(ANDROID_UA);
  renderScreen();

  expect(
    screen.queryByRole("button", { name: "Apple로 시작하기" }),
  ).not.toBeInTheDocument();
  expect(kakaoButton()).toBeInTheDocument();
  expect(naverButton()).toBeEnabled();
});

test("iOS 앱에서는 Apple 버튼을 보여준다", () => {
  enterApp();
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(IOS_UA);
  renderScreen();

  expect(appleButton()).toBeEnabled();
});

test("화면을 떠난 뒤 온 결과로는 로그인하지 않는다", async () => {
  const user = userEvent.setup();
  enterApp();
  const loginRequest = vi.fn();
  server.use(
    http.post(apiUrl(AUTH_ENDPOINTS.kakaoLogin), () => {
      loginRequest();
      return HttpResponse.json({ needsProfileSetup: false, memberId: 1 });
    }),
  );
  const { unmount } = renderScreen();

  await user.click(kakaoButton());
  unmount();
  sendTokenResult({ provider: "kakao", status: "success", token: "t" });

  expect(loginRequest).not.toHaveBeenCalled();
});
