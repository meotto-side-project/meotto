import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Providers from "@/app/providers";
import { memberQueryKeys } from "@/lib/member/queryKeys";
import { MEMBER_ENDPOINTS } from "@/lib/member/url";
import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { AUTH_ENDPOINTS } from "../../constants/url";
import AuthGuard from "./AuthGuard";

const replace = vi.fn<(path: string) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/",
}));

const LOGOUT_MESSAGE = JSON.stringify({ type: "AUTH_LOGOUT" });
// Providers가 뜨면 항상 보내는 요청. 이것 말고는 앱으로 나가는 메시지가 없어야 한다.
const PUSH_TOKEN_REQUEST = JSON.stringify({ type: "REQUEST_PUSH_TOKEN" });
const PROTECTED_TEXT = "보호된 내용";

let postMessage: ReturnType<typeof vi.fn<(message: string) => void>>;

const renderGuard = () =>
  render(
    <Providers>
      <AuthGuard>
        <p>{PROTECTED_TEXT}</p>
      </AuthGuard>
    </Providers>,
  );

const meResponse = (profileCompleted: boolean) =>
  HttpResponse.json({
    id: 1,
    nickname: "토마토",
    handle: profileCompleted ? "tomato" : null,
    profileImageUrl: null,
    notificationEnabled: true,
    boardPublic: true,
    sentPraiseVisibility: "ALL",
    profileCompleted,
  });

const errorResponse = (name: string, status: number) =>
  HttpResponse.json({ name, message: name }, { status });

beforeEach(() => {
  postMessage = vi.fn<(message: string) => void>();
  window.ReactNativeWebView = { postMessage };
  replace.mockClear();
});

afterEach(() => {
  delete window.ReactNativeWebView;
});

it("프로필을 마친 회원이면 보호된 내용을 보여준다", async () => {
  server.use(http.get(apiUrl(MEMBER_ENDPOINTS.me), () => meResponse(true)));
  renderGuard();

  expect(await screen.findByText(PROTECTED_TEXT)).toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
  expect(postMessage.mock.calls).toEqual([[PUSH_TOKEN_REQUEST]]);
});

it("설정 값이 null인 가입 직후 응답도 스키마를 통과해 보호된 내용을 보여준다", async () => {
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () =>
      HttpResponse.json({
        id: 1,
        nickname: "토마토",
        handle: "tomato",
        profileImageUrl: null,
        notificationEnabled: null,
        boardPublic: null,
        sentPraiseVisibility: "ALL",
        profileCompleted: true,
      }),
    ),
  );
  renderGuard();

  expect(await screen.findByText(PROTECTED_TEXT)).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});

it("내 정보를 기다리는 동안에는 보호된 내용을 렌더링하지 않는다", async () => {
  let respond: () => void = () => undefined;
  let calls = 0;
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), async () => {
      calls += 1;
      await new Promise<void>((resolve) => {
        respond = resolve;
      });
      return meResponse(true);
    }),
  );
  renderGuard();

  await waitFor(() => expect(calls).toBe(1));
  expect(screen.queryByText(PROTECTED_TEXT)).not.toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();

  respond();
  expect(await screen.findByText(PROTECTED_TEXT)).toBeInTheDocument();
});

it("프로필을 마치지 않은 회원이면 보호된 내용 없이 프로필 설정 화면으로 이동한다", async () => {
  let calls = 0;
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () => {
      calls += 1;
      return meResponse(false);
    }),
  );
  renderGuard();

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/signup"));
  expect(replace).toHaveBeenCalledOnce();
  expect(calls).toBe(1);
  expect(screen.queryByText(PROTECTED_TEXT)).not.toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(postMessage.mock.calls).toEqual([[PUSH_TOKEN_REQUEST]]);
});

it("캐시에 가입 전 정보가 남아 있어도 다시 불러온 정보가 프로필 완료면 이동하지 않는다", async () => {
  server.use(http.get(apiUrl(MEMBER_ENDPOINTS.me), () => meResponse(true)));
  const queryClient = new QueryClient();
  queryClient.setQueryData(memberQueryKeys.me(), {
    id: 1,
    nickname: "토마토",
    handle: null,
    profileImageUrl: null,
    notificationEnabled: true,
    boardPublic: true,
    sentPraiseVisibility: "ALL",
    profileCompleted: false,
  });
  render(
    <QueryClientProvider client={queryClient}>
      <AuthGuard>
        <p>{PROTECTED_TEXT}</p>
      </AuthGuard>
    </QueryClientProvider>,
  );

  expect(await screen.findByText(PROTECTED_TEXT)).toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});

describe("세션 종료", () => {
  it("재발급이 4xx로 실패하면 보호된 내용 없이 AUTH_LOGOUT을 보내고 로그인 화면으로 이동한다", async () => {
    server.use(
      http.get(apiUrl(MEMBER_ENDPOINTS.me), () =>
        errorResponse("INVALID_TOKEN", 401),
      ),
      http.post(apiUrl(AUTH_ENDPOINTS.reissue), () =>
        errorResponse("REFRESH_TOKEN_NOT_FOUND", 401),
      ),
    );
    renderGuard();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
    expect(replace).toHaveBeenCalledOnce();
    expect(postMessage).toHaveBeenCalledWith(LOGOUT_MESSAGE);
    expect(screen.queryByText(PROTECTED_TEXT)).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("세션을 유지하는 실패", () => {
  it("서버 오류(5xx)면 이동 없이 안내를 보여주고, 다시 시도로 다시 불러온다", async () => {
    let calls = 0;
    server.use(
      http.get(apiUrl(MEMBER_ENDPOINTS.me), () => {
        calls += 1;
        return calls === 1
          ? errorResponse("INTERNAL_SERVER_ERROR", 500)
          : meResponse(true);
      }),
    );
    const user = userEvent.setup();
    renderGuard();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "정보를 불러오지 못했어요.",
    );
    expect(screen.queryByText(PROTECTED_TEXT)).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
    expect(postMessage.mock.calls).toEqual([[PUSH_TOKEN_REQUEST]]);

    await user.click(screen.getByRole("button", { name: "다시 시도" }));

    expect(await screen.findByText(PROTECTED_TEXT)).toBeInTheDocument();
    expect(calls).toBe(2);
    expect(replace).not.toHaveBeenCalled();
  });

  it("네트워크 오류면 이동 없이 안내를 보여준다", async () => {
    server.use(
      http.get(apiUrl(MEMBER_ENDPOINTS.me), () => HttpResponse.error()),
    );
    renderGuard();

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.queryByText(PROTECTED_TEXT)).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
    expect(postMessage.mock.calls).toEqual([[PUSH_TOKEN_REQUEST]]);
  });

  it("재발급이 5xx로 실패하면 이동 없이 안내를 보여준다", async () => {
    server.use(
      http.get(apiUrl(MEMBER_ENDPOINTS.me), () =>
        errorResponse("INVALID_TOKEN", 401),
      ),
      http.post(apiUrl(AUTH_ENDPOINTS.reissue), () =>
        errorResponse("INTERNAL_SERVER_ERROR", 500),
      ),
    );
    renderGuard();

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.queryByText(PROTECTED_TEXT)).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
    expect(postMessage.mock.calls).toEqual([[PUSH_TOKEN_REQUEST]]);
  });
});
