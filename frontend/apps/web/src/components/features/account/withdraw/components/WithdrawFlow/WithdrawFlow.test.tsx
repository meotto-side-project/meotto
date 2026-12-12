import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { AUTH_PATHS } from "@/lib/api/authPaths";
import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { accountQueryKeys } from "../../../constants/queryKeys";
import { ACCOUNT_ENDPOINTS } from "../../../constants/url";
import { WITHDRAW_MESSAGES } from "../../constants/messages";
import WithdrawFlow from "./WithdrawFlow";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

let queryClient: QueryClient;
let withdrawRequests: number;

const renderFlow = () => {
  queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <WithdrawFlow />
    </QueryClientProvider>,
  );
};

const useWithdrawResponse = (respond: () => Response | Promise<Response>) =>
  server.use(
    http.delete(apiUrl(ACCOUNT_ENDPOINTS.withdraw), () => {
      withdrawRequests += 1;
      return respond();
    }),
  );

const openConfirm = () =>
  userEvent.click(
    screen.getByRole("button", { name: WITHDRAW_MESSAGES.trigger }),
  );

const confirmDialog = () =>
  screen.queryByRole("dialog", { name: WITHDRAW_MESSAGES.confirmTitle });

const doneDialog = () =>
  screen.queryByRole("dialog", { name: WITHDRAW_MESSAGES.doneTitle });

const clickButton = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

const AUTH_LOGOUT_MESSAGE = JSON.stringify({ type: "AUTH_LOGOUT" });
const postMessage = vi.fn();

beforeEach(() => {
  replace.mockClear();
  postMessage.mockClear();
  window.ReactNativeWebView = { postMessage };
  withdrawRequests = 0;
  useWithdrawResponse(() => new HttpResponse(null, { status: 204 }));
});

afterEach(() => {
  delete window.ReactNativeWebView;
});

test("탈퇴가 성공하면 앱에 AUTH_LOGOUT을 보낸다", async () => {
  renderFlow();
  await openConfirm();

  await clickButton(WITHDRAW_MESSAGES.submit);
  await screen.findByRole("dialog", { name: WITHDRAW_MESSAGES.doneTitle });

  expect(postMessage).toHaveBeenCalledExactlyOnceWith(AUTH_LOGOUT_MESSAGE);
});

test("탈퇴 요청이 서버 오류로 실패하면 AUTH_LOGOUT을 보내지 않는다", async () => {
  useWithdrawResponse(() =>
    HttpResponse.json(
      { name: "INTERNAL_SERVER_ERROR", message: "서버 메시지" },
      { status: 500 },
    ),
  );
  renderFlow();
  await openConfirm();

  await clickButton(WITHDRAW_MESSAGES.submit);
  await waitFor(() => expect(confirmDialog()).not.toBeInTheDocument());

  expect(postMessage).not.toHaveBeenCalled();
});

test("회원탈퇴를 누르면 확인 팝업 문구와 취소·탈퇴하기 버튼을 보여준다", async () => {
  renderFlow();
  expect(confirmDialog()).not.toBeInTheDocument();

  await openConfirm();

  const dialog = confirmDialog();
  expect(dialog).toBeInTheDocument();
  expect(dialog).toHaveAttribute("aria-modal", "true");
  expect(dialog).toHaveAccessibleDescription(
    WITHDRAW_MESSAGES.confirmDescription,
  );
  expect(
    screen.getByRole("button", { name: WITHDRAW_MESSAGES.cancel }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: WITHDRAW_MESSAGES.submit }),
  ).toBeInTheDocument();
});

test("취소를 누르면 팝업만 닫히고 탈퇴 요청을 보내지 않는다", async () => {
  renderFlow();
  await openConfirm();

  await clickButton(WITHDRAW_MESSAGES.cancel);

  expect(confirmDialog()).not.toBeInTheDocument();
  expect(doneDialog()).not.toBeInTheDocument();
  expect(withdrawRequests).toBe(0);
  expect(replace).not.toHaveBeenCalled();
});

test("Escape를 누르면 확인 팝업만 닫히고 탈퇴 요청을 보내지 않는다", async () => {
  renderFlow();
  await openConfirm();

  await userEvent.keyboard("{Escape}");

  expect(confirmDialog()).not.toBeInTheDocument();
  expect(withdrawRequests).toBe(0);
});

test("탈퇴하기를 누르면 DELETE 요청 후 완료 팝업을 보여준다", async () => {
  renderFlow();
  await openConfirm();

  await clickButton(WITHDRAW_MESSAGES.submit);

  const dialog = await screen.findByRole("dialog", {
    name: WITHDRAW_MESSAGES.doneTitle,
  });
  expect(dialog).toHaveAccessibleDescription(WITHDRAW_MESSAGES.doneDescription);
  expect(confirmDialog()).not.toBeInTheDocument();
  expect(withdrawRequests).toBe(1);
  expect(replace).not.toHaveBeenCalled();
});

test("탈퇴가 성공하면 완료 팝업을 띄우는 시점에 쿼리 캐시를 비운다", async () => {
  renderFlow();
  queryClient.setQueryData(accountQueryKeys.me(), { id: 1 });
  await openConfirm();

  await clickButton(WITHDRAW_MESSAGES.submit);
  await screen.findByRole("dialog", { name: WITHDRAW_MESSAGES.doneTitle });

  expect(queryClient.getQueryData(accountQueryKeys.me())).toBeUndefined();
  expect(replace).not.toHaveBeenCalled();
});

test("완료 팝업의 확인을 누르면 로그인 화면으로 이동한다", async () => {
  renderFlow();
  await openConfirm();
  await clickButton(WITHDRAW_MESSAGES.submit);
  await screen.findByRole("dialog", { name: WITHDRAW_MESSAGES.doneTitle });

  await clickButton(WITHDRAW_MESSAGES.doneConfirm);

  expect(replace).toHaveBeenCalledWith("/login");
});

test("탈퇴 요청이 실패하면 쿼리 캐시를 그대로 둔다", async () => {
  useWithdrawResponse(() =>
    HttpResponse.json(
      { name: "INTERNAL_SERVER_ERROR", message: "서버 메시지" },
      { status: 500 },
    ),
  );
  renderFlow();
  queryClient.setQueryData(accountQueryKeys.me(), { id: 1 });
  await openConfirm();

  await clickButton(WITHDRAW_MESSAGES.submit);
  await waitFor(() => expect(confirmDialog()).not.toBeInTheDocument());

  expect(queryClient.getQueryData(accountQueryKeys.me())).toEqual({ id: 1 });
});

test("완료 팝업은 Escape로 닫히지 않는다", async () => {
  renderFlow();
  await openConfirm();
  await clickButton(WITHDRAW_MESSAGES.submit);
  await screen.findByRole("dialog", { name: WITHDRAW_MESSAGES.doneTitle });

  await userEvent.keyboard("{Escape}");

  expect(doneDialog()).toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});

test("탈퇴 요청이 실패하면 완료 팝업 없이 확인 팝업을 닫고 에러 토스트를 보여준다", async () => {
  useWithdrawResponse(() =>
    HttpResponse.json(
      { name: "INTERNAL_SERVER_ERROR", message: "서버 메시지" },
      { status: 500 },
    ),
  );
  renderFlow();
  await openConfirm();

  await clickButton(WITHDRAW_MESSAGES.submit);

  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent(
      WITHDRAW_MESSAGES.serverError,
    ),
  );
  expect(confirmDialog()).not.toBeInTheDocument();
  expect(doneDialog()).not.toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});

test("재발급까지 실패해 세션이 끝나면 에러 토스트 없이 확인 팝업만 닫는다", async () => {
  useWithdrawResponse(() =>
    HttpResponse.json(
      { name: "UNAUTHORIZED", message: "서버 메시지" },
      { status: 401 },
    ),
  );
  server.use(
    http.post(apiUrl(AUTH_PATHS.reissue), () =>
      HttpResponse.json(
        { name: "INVALID_REFRESH_TOKEN", message: "서버 메시지" },
        { status: 401 },
      ),
    ),
  );
  renderFlow();
  await openConfirm();

  await clickButton(WITHDRAW_MESSAGES.submit);
  await waitFor(() => expect(confirmDialog()).not.toBeInTheDocument());

  expect(screen.getByRole("status")).not.toHaveTextContent(
    WITHDRAW_MESSAGES.serverError,
  );
  expect(doneDialog()).not.toBeInTheDocument();
});

test("네트워크 실패도 에러 토스트로 안내한다", async () => {
  useWithdrawResponse(() => HttpResponse.error());
  renderFlow();
  await openConfirm();

  await clickButton(WITHDRAW_MESSAGES.submit);

  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent(
      WITHDRAW_MESSAGES.serverError,
    ),
  );
  expect(doneDialog()).not.toBeInTheDocument();
});

test("요청 중에는 탈퇴하기를 다시 눌러도 요청을 한 번만 보낸다", async () => {
  const { promise: released, resolve: release } = Promise.withResolvers<void>();
  useWithdrawResponse(async () => {
    await released;
    return new HttpResponse(null, { status: 204 });
  });
  renderFlow();
  await openConfirm();

  await clickButton(WITHDRAW_MESSAGES.submit);
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: WITHDRAW_MESSAGES.submit }),
    ).toBeDisabled(),
  );
  await clickButton(WITHDRAW_MESSAGES.submit);
  expect(
    screen.getByRole("button", { name: WITHDRAW_MESSAGES.cancel }),
  ).toBeDisabled();

  release();

  await screen.findByRole("dialog", { name: WITHDRAW_MESSAGES.doneTitle });
  expect(withdrawRequests).toBe(1);
});

test("요청 중에는 Escape를 눌러도 확인 팝업이 닫히지 않는다", async () => {
  const { promise: released, resolve: release } = Promise.withResolvers<void>();
  useWithdrawResponse(async () => {
    await released;
    return new HttpResponse(null, { status: 204 });
  });
  renderFlow();
  await openConfirm();

  await clickButton(WITHDRAW_MESSAGES.submit);
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: WITHDRAW_MESSAGES.submit }),
    ).toBeDisabled(),
  );
  await userEvent.keyboard("{Escape}");

  expect(confirmDialog()).toBeInTheDocument();

  release();

  await screen.findByRole("dialog", { name: WITHDRAW_MESSAGES.doneTitle });
  expect(withdrawRequests).toBe(1);
});

describe("포커스와 바깥 다이얼로그", () => {
  const outerEscape = vi.fn();
  const handleOuterKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") outerEscape();
  };

  beforeEach(() => {
    outerEscape.mockClear();
    document.addEventListener("keydown", handleOuterKeyDown);
  });

  afterEach(() => {
    document.removeEventListener("keydown", handleOuterKeyDown);
  });

  test("팝업이 열리면 팝업으로 포커스가 가고, 취소하면 회원탈퇴 버튼으로 돌아온다", async () => {
    renderFlow();
    await openConfirm();

    expect(confirmDialog()).toHaveFocus();

    await clickButton(WITHDRAW_MESSAGES.cancel);

    expect(
      screen.getByRole("button", { name: WITHDRAW_MESSAGES.trigger }),
    ).toHaveFocus();
  });

  test("팝업에서 누른 Escape는 바깥 document 리스너로 전달되지 않는다", async () => {
    renderFlow();
    await openConfirm();

    await userEvent.keyboard("{Escape}");

    expect(outerEscape).not.toHaveBeenCalled();
  });

  test("Tab과 Shift+Tab으로 이동해도 포커스가 팝업 밖으로 나가지 않는다", async () => {
    const user = userEvent.setup();
    renderFlow();
    await openConfirm();
    const cancel = screen.getByRole("button", {
      name: WITHDRAW_MESSAGES.cancel,
    });
    const submit = screen.getByRole("button", {
      name: WITHDRAW_MESSAGES.submit,
    });

    await user.tab();
    expect(cancel).toHaveFocus();
    await user.tab();
    expect(submit).toHaveFocus();
    await user.tab();
    expect(cancel).toHaveFocus();
    await user.tab({ shift: true });
    expect(submit).toHaveFocus();
  });

  test("요청 중 버튼이 모두 비활성이어도 Tab 포커스는 팝업에 머문다", async () => {
    const user = userEvent.setup();
    const { promise: released, resolve: release } =
      Promise.withResolvers<void>();
    useWithdrawResponse(async () => {
      await released;
      return new HttpResponse(null, { status: 204 });
    });
    renderFlow();
    await openConfirm();
    await clickButton(WITHDRAW_MESSAGES.submit);
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: WITHDRAW_MESSAGES.submit }),
      ).toBeDisabled(),
    );

    await user.tab();

    expect(confirmDialog()).toHaveFocus();
    release();
    await screen.findByRole("dialog", { name: WITHDRAW_MESSAGES.doneTitle });
  });
});
