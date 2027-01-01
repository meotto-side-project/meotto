import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Providers from "@/app/providers";
import { AUTH_ENDPOINTS } from "@/components/features/auth/constants/url";
import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { ACCOUNT_MESSAGES } from "../../constants/messages";
import { ACCOUNT_ENDPOINTS } from "../../constants/url";
import LogoutButton from "./LogoutButton";

const replace = vi.fn<(path: string) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/",
}));

const LOGOUT_MESSAGE = JSON.stringify({ type: "AUTH_LOGOUT" });
// Providers가 뜨면 항상 보내는 요청. 이것 말고는 앱으로 나가는 메시지가 없어야 한다.
const PUSH_TOKEN_REQUEST = JSON.stringify({ type: "REQUEST_PUSH_TOKEN" });

let postMessage: ReturnType<typeof vi.fn<(message: string) => void>>;

const renderButton = () =>
  render(
    <Providers>
      <LogoutButton />
    </Providers>,
  );

const getButton = () => screen.getByRole("button", { name: "로그아웃" });

const errorResponse = (name: string, status: number) =>
  HttpResponse.json({ name, message: name }, { status });

const invalidToken = () => errorResponse("INVALID_TOKEN", 401);

beforeEach(() => {
  postMessage = vi.fn<(message: string) => void>();
  window.ReactNativeWebView = { postMessage };
  replace.mockClear();
});

afterEach(() => {
  delete window.ReactNativeWebView;
});

describe("로그아웃 성공", () => {
  it("앱에 AUTH_LOGOUT을 보내고 로그인 화면으로 이동한다", async () => {
    const user = userEvent.setup();
    renderButton();

    await user.click(getButton());

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
    expect(replace).toHaveBeenCalledOnce();
    expect(postMessage).toHaveBeenCalledWith(LOGOUT_MESSAGE);
  });

  it("요청이 진행 중이면 버튼을 비활성화해 다시 누를 수 없다", async () => {
    let respond: () => void = () => undefined;
    let calls = 0;
    server.use(
      http.post(apiUrl(ACCOUNT_ENDPOINTS.logout), async () => {
        calls += 1;
        await new Promise<void>((resolve) => {
          respond = resolve;
        });
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    renderButton();

    await user.click(getButton());

    await waitFor(() => expect(getButton()).toBeDisabled());
    await waitFor(() => expect(calls).toBe(1));
    await user.click(getButton());
    expect(calls).toBe(1);

    respond();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
  });

  it("로그아웃 요청 중 버튼이 사라져도 성공하면 세션 종료 처리가 실행된다", async () => {
    let respond: () => void = () => undefined;
    let calls = 0;
    server.use(
      http.post(apiUrl(ACCOUNT_ENDPOINTS.logout), async () => {
        calls += 1;
        await new Promise<void>((resolve) => {
          respond = resolve;
        });
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    const { rerender } = renderButton();

    await user.click(getButton());
    await waitFor(() => expect(getButton()).toBeDisabled());
    await waitFor(() => expect(calls).toBe(1));
    // 계정관리 시트가 닫혀 버튼만 사라지는 상황이다. Providers(QueryClient)는 남긴다.
    rerender(<Providers>{null}</Providers>);
    expect(
      screen.queryByRole("button", { name: "로그아웃" }),
    ).not.toBeInTheDocument();

    respond();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
    expect(replace).toHaveBeenCalledOnce();
    expect(postMessage).toHaveBeenCalledWith(LOGOUT_MESSAGE);
  });
});

describe("이미 세션이 끝난 경우", () => {
  it("재발급이 4xx로 실패하면 AUTH_LOGOUT을 보내고 로그인 화면으로 이동한다", async () => {
    server.use(
      http.post(apiUrl(ACCOUNT_ENDPOINTS.logout), invalidToken),
      http.post(apiUrl(AUTH_ENDPOINTS.reissue), () =>
        errorResponse("REFRESH_TOKEN_NOT_FOUND", 401),
      ),
    );
    const user = userEvent.setup();
    renderButton();

    await user.click(getButton());

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
    expect(replace).toHaveBeenCalledOnce();
    expect(postMessage).toHaveBeenCalledWith(LOGOUT_MESSAGE);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("재발급 후 재시도도 401이면 로그인 화면으로 이동한다", async () => {
    server.use(http.post(apiUrl(ACCOUNT_ENDPOINTS.logout), invalidToken));
    const user = userEvent.setup();
    renderButton();

    await user.click(getButton());

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
    expect(postMessage).toHaveBeenCalledWith(LOGOUT_MESSAGE);
  });
});

describe("세션을 유지하는 실패", () => {
  const expectSessionKept = async () => {
    await waitFor(() => expect(getButton()).toBeEnabled());
    expect(postMessage.mock.calls).toEqual([[PUSH_TOKEN_REQUEST]]);
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent(
      ACCOUNT_MESSAGES.serverError,
    );
  };

  it("서버 오류(5xx)면 전송·이동 없이 다시 누를 수 있다", async () => {
    let calls = 0;
    server.use(
      http.post(apiUrl(ACCOUNT_ENDPOINTS.logout), () => {
        calls += 1;
        return errorResponse("INTERNAL_SERVER_ERROR", 500);
      }),
    );
    const user = userEvent.setup();
    renderButton();

    await user.click(getButton());
    await waitFor(() => expect(calls).toBe(1));
    await expectSessionKept();
  });

  it("네트워크 오류면 전송·이동 없이 다시 누를 수 있다", async () => {
    let calls = 0;
    server.use(
      http.post(apiUrl(ACCOUNT_ENDPOINTS.logout), () => {
        calls += 1;
        return HttpResponse.error();
      }),
    );
    const user = userEvent.setup();
    renderButton();

    await user.click(getButton());
    await waitFor(() => expect(calls).toBe(1));
    await expectSessionKept();
  });

  it("재발급이 5xx로 실패하면 전송·이동하지 않는다", async () => {
    let reissued = 0;
    server.use(
      http.post(apiUrl(ACCOUNT_ENDPOINTS.logout), invalidToken),
      http.post(apiUrl(AUTH_ENDPOINTS.reissue), () => {
        reissued += 1;
        return errorResponse("INTERNAL_SERVER_ERROR", 500);
      }),
    );
    const user = userEvent.setup();
    renderButton();

    await user.click(getButton());
    await waitFor(() => expect(reissued).toBe(1));
    await expectSessionKept();
  });

  it("재발급이 네트워크 오류로 실패하면 전송·이동하지 않는다", async () => {
    let reissued = 0;
    server.use(
      http.post(apiUrl(ACCOUNT_ENDPOINTS.logout), invalidToken),
      http.post(apiUrl(AUTH_ENDPOINTS.reissue), () => {
        reissued += 1;
        return HttpResponse.error();
      }),
    );
    const user = userEvent.setup();
    renderButton();

    await user.click(getButton());
    await waitFor(() => expect(reissued).toBe(1));
    await expectSessionKept();
  });
});
