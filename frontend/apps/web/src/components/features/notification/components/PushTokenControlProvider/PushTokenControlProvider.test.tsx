import { onlineManager } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Activity, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Providers from "@/app/providers";
import LogoutButton from "@/components/features/account/components/LogoutButton/LogoutButton";
import { ACCOUNT_ENDPOINTS } from "@/components/features/account/constants/url";
import WithdrawFlow from "@/components/features/account/withdraw/components/WithdrawFlow/WithdrawFlow";
import { WITHDRAW_MESSAGES } from "@/components/features/account/withdraw/constants/messages";
import { AUTH_PATHS } from "@/lib/api/authPaths";
import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { NOTIFICATION_ENDPOINTS } from "../../constants/url";
import { resetFcmRegistrationGate } from "../../utils/fcmRegistrationGate";
import {
  resetPushTokenStore,
  setPushTokenResult,
} from "../../utils/pushTokenStore";
import FcmTokenRegistrar from "../FcmTokenRegistrar/FcmTokenRegistrar";
import { PUSH_TOKEN_CONTROL_TIMEOUT_MS } from "./PushTokenControlProvider";

const { replace } = vi.hoisted(() => ({
  replace: vi.fn<(path: string) => void>(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/",
}));

type Respond = () => Response | Promise<Response>;

const C2 = "C-2";
const LOGOUT = "logout";
const WITHDRAW = "withdraw";
const c1 = (token: string | null) => `C-1 ${token}`;

const noContent = () => new HttpResponse(null, { status: 204 });
const serverError = () =>
  HttpResponse.json(
    { name: "INTERNAL_SERVER_ERROR", message: "error" },
    { status: 500 },
  );
const unauthorized = () =>
  HttpResponse.json(
    { name: "INVALID_TOKEN", message: "error" },
    { status: 401 },
  );

/** open()을 부를 때까지 응답하지 않는다. */
const holdResponse = () => {
  const { promise, resolve } = Promise.withResolvers<void>();
  return {
    open: () => resolve(),
    respond: async () => {
      await promise;
      return noContent();
    },
  };
};

// 서버가 받은 요청을 받은 순서대로 적는다.
let calls: string[];
let unregisterSignal: AbortSignal | undefined;

const respondRegister = (respond: Respond) =>
  server.use(
    http.post(apiUrl(NOTIFICATION_ENDPOINTS.fcmToken), async ({ request }) => {
      const { fcmToken } = (await request.json()) as {
        fcmToken: string | null;
      };
      calls.push(c1(fcmToken));
      return respond();
    }),
  );

const respondUnregister = (respond: Respond) =>
  server.use(
    http.delete(apiUrl(NOTIFICATION_ENDPOINTS.fcmToken), ({ request }) => {
      calls.push(C2);
      unregisterSignal = request.signal;
      return respond();
    }),
  );

const respondLogout = (respond: Respond) =>
  server.use(
    http.post(apiUrl(ACCOUNT_ENDPOINTS.logout), () => {
      calls.push(LOGOUT);
      return respond();
    }),
  );

const respondWithdraw = (respond: Respond) =>
  server.use(
    http.delete(apiUrl(ACCOUNT_ENDPOINTS.withdraw), () => {
      calls.push(WITHDRAW);
      return respond();
    }),
  );

const failReissue = () =>
  server.use(http.post(apiUrl(AUTH_PATHS.reissue), unauthorized));

const waitForCalls = (expected: string[]) =>
  waitFor(() => expect(calls).toEqual(expected));

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

// 나가면 안 되는 요청이 실제로 없는지 보려면 요청이 나갈 시간을 흘려야 한다.
const flush = () => advance(100);

const returnToApp = () => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
};

const receiveToken = (token: string) =>
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: JSON.stringify({
          type: "PUSH_TOKEN_RESULT",
          payload: { status: "granted", token },
        }),
      }),
    );
  });

const renderScreen = (children: ReactNode) => {
  const view = render(
    <Providers>
      <FcmTokenRegistrar />
      {children}
    </Providers>,
  );
  return {
    hideChildren: () =>
      view.rerender(
        <Providers>
          <FcmTokenRegistrar />
        </Providers>,
      ),
  };
};

const click = (name: string) =>
  userEvent
    .setup({ advanceTimers: vi.advanceTimersByTime })
    .click(screen.getByRole("button", { name }));

const logoutButton = () => screen.getByRole("button", { name: "로그아웃" });

beforeEach(() => {
  // 3초 제한을 앞당기려고 가짜 타이머를 쓰고, MSW 응답과 대기는 실제 시간처럼 흐르게 둔다.
  vi.useFakeTimers({ shouldAdvanceTime: true });
  resetPushTokenStore();
  resetFcmRegistrationGate();
  replace.mockClear();
  calls = [];
  unregisterSignal = undefined;
  window.ReactNativeWebView = { postMessage: vi.fn() };
  setPushTokenResult({ status: "granted", token: "a" });
  respondRegister(noContent);
  respondUnregister(noContent);
  respondLogout(noContent);
  respondWithdraw(noContent);
});

afterEach(() => {
  onlineManager.setOnline(true);
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete window.ReactNativeWebView;
});

describe("로그아웃", () => {
  const renderLogout = async () => {
    const view = renderScreen(<LogoutButton />);
    await waitForCalls([c1("a")]);
    return view;
  };

  const expectLoggedOut = async () => {
    await waitFor(() =>
      expect(replace).toHaveBeenCalledExactlyOnceWith("/login"),
    );
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  };

  it("토큰을 해제한 뒤 로그아웃을 각각 한 번씩 요청한다", async () => {
    await renderLogout();

    await click("로그아웃");

    await expectLoggedOut();
    expect(calls).toEqual([c1("a"), C2, LOGOUT]);
  });

  it.each([
    ["서버 오류", serverError],
    ["네트워크 오류", () => HttpResponse.error()],
  ])(
    "토큰 해제가 %s로 실패해도 오류 안내 없이 로그아웃한다",
    async (_, respond) => {
      respondUnregister(respond);
      await renderLogout();

      await click("로그아웃");

      await expectLoggedOut();
      expect(calls).toEqual([c1("a"), C2, LOGOUT]);
    },
  );

  it("토큰 해제가 응답하지 않으면 3초 뒤 그 요청을 취소하고 로그아웃한다", async () => {
    const held = holdResponse();
    respondUnregister(held.respond);
    await renderLogout();

    await click("로그아웃");
    await waitForCalls([c1("a"), C2]);
    await advance(PUSH_TOKEN_CONTROL_TIMEOUT_MS / 2);
    expect(calls).toEqual([c1("a"), C2]);
    expect(unregisterSignal?.aborted).toBe(false);

    await advance(PUSH_TOKEN_CONTROL_TIMEOUT_MS / 2);

    await expectLoggedOut();
    expect(calls).toEqual([c1("a"), C2, LOGOUT]);
    expect(unregisterSignal?.aborted).toBe(true);
    held.open();
  });

  it("진행 중인 토큰 등록이 끝난 뒤에 토큰을 해제한다", async () => {
    const held = holdResponse();
    respondRegister(held.respond);
    await renderLogout();

    await click("로그아웃");
    await flush();
    expect(calls).toEqual([c1("a")]);

    held.open();

    await expectLoggedOut();
    expect(calls).toEqual([c1("a"), C2, LOGOUT]);
  });

  it("토큰 등록이 3초 넘게 끝나지 않으면 토큰 해제 없이 로그아웃하고, 늦게 끝나도 해제하지 않는다", async () => {
    const held = holdResponse();
    respondRegister(held.respond);
    await renderLogout();

    await click("로그아웃");
    await advance(PUSH_TOKEN_CONTROL_TIMEOUT_MS);
    await expectLoggedOut();

    held.open();
    await flush();

    expect(calls).toEqual([c1("a"), LOGOUT]);
  });

  it("오프라인이라 멈춘 토큰 해제는 다시 온라인이 되어도 나가지 않는다", async () => {
    const held = holdResponse();
    respondRegister(held.respond);
    await renderLogout();
    await click("로그아웃");
    await waitFor(() => expect(logoutButton()).toBeDisabled());

    act(() => onlineManager.setOnline(false));
    held.open();
    await advance(PUSH_TOKEN_CONTROL_TIMEOUT_MS);
    await expectLoggedOut();

    act(() => onlineManager.setOnline(true));
    await flush();

    expect(calls).toEqual([c1("a"), LOGOUT]);
  });

  it("로그아웃하는 동안과 성공한 뒤에는 앱 복귀와 새 토큰에도 등록하지 않는다", async () => {
    const held = holdResponse();
    respondUnregister(held.respond);
    await renderLogout();
    await click("로그아웃");
    await waitForCalls([c1("a"), C2]);

    returnToApp();
    receiveToken("b");
    await flush();
    expect(calls).toEqual([c1("a"), C2]);

    held.open();
    await expectLoggedOut();
    returnToApp();
    receiveToken("c");
    await flush();

    expect(calls).toEqual([c1("a"), C2, LOGOUT]);
  });

  it("진행 중인 등록을 기다리는 동안 온 새 토큰은 등록이 끝나도 보내지 않는다", async () => {
    const held = holdResponse();
    respondRegister(held.respond);
    await renderLogout();
    receiveToken("b");
    await click("로그아웃");
    receiveToken("c");

    held.open();

    await expectLoggedOut();
    await flush();
    expect(calls).toEqual([c1("a"), C2, LOGOUT]);
  });

  it("로그아웃이 서버 오류로 실패하면 그사이 받은 최신 토큰을 다시 등록한다", async () => {
    const held = holdResponse();
    respondUnregister(held.respond);
    respondLogout(serverError);
    await renderLogout();
    await click("로그아웃");
    await waitForCalls([c1("a"), C2]);
    receiveToken("b");

    held.open();

    await waitForCalls([c1("a"), C2, LOGOUT, c1("b")]);
    expect(replace).not.toHaveBeenCalled();

    await flush();
    returnToApp();
    await waitForCalls([c1("a"), C2, LOGOUT, c1("b"), c1("b")]);
  });

  it("요청 중 로그아웃 버튼이 사라져도 실패하면 토큰을 다시 등록한다", async () => {
    const held = holdResponse();
    respondUnregister(held.respond);
    respondLogout(serverError);
    const { hideChildren } = await renderLogout();
    await click("로그아웃");
    await waitForCalls([c1("a"), C2]);

    hideChildren();
    held.open();

    await waitForCalls([c1("a"), C2, LOGOUT, c1("a")]);
  });

  it.each([
    ["새 토큰을 받았으면 그 토큰을", "b"],
    ["토큰이 그대로여도 같은 토큰을", "a"],
  ])(
    "앞선 등록이 아직 진행 중일 때 로그아웃이 실패하면, %s 그 등록이 끝난 뒤 등록한다",
    async (_, latest) => {
      const held = holdResponse();
      respondRegister(held.respond);
      respondLogout(serverError);
      await renderLogout();
      await click("로그아웃");
      receiveToken(latest);
      await advance(PUSH_TOKEN_CONTROL_TIMEOUT_MS);
      await waitFor(() => expect(logoutButton()).toBeEnabled());
      expect(calls).toEqual([c1("a"), LOGOUT]);

      held.open();

      await waitForCalls([c1("a"), LOGOUT, c1(latest)]);
    },
  );

  it("세션이 끝나 로그아웃이 실패하면 토큰을 다시 등록하지 않는다", async () => {
    respondLogout(unauthorized);
    failReissue();
    await renderLogout();

    await click("로그아웃");

    await expectLoggedOut();
    returnToApp();
    await flush();
    expect(calls).toEqual([c1("a"), C2, LOGOUT]);
  });
});

describe("회원탈퇴", () => {
  const renderWithdraw = async () => {
    renderScreen(<WithdrawFlow />);
    await waitForCalls([c1("a")]);
  };

  const withdraw = async () => {
    await click(WITHDRAW_MESSAGES.trigger);
    await click(WITHDRAW_MESSAGES.submit);
  };

  const findDoneDialog = () =>
    screen.findByRole("dialog", { name: WITHDRAW_MESSAGES.doneTitle });

  it("토큰 해제를 부르지 않고, 성공한 뒤에는 앱으로 돌아와도 등록하지 않아 완료 팝업이 남는다", async () => {
    await renderWithdraw();

    await withdraw();
    await findDoneDialog();
    returnToApp();
    receiveToken("b");
    await flush();

    expect(calls).toEqual([c1("a"), WITHDRAW]);
    expect(await findDoneDialog()).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("진행 중인 토큰 등록이 끝난 뒤에 탈퇴를 요청한다", async () => {
    const held = holdResponse();
    respondRegister(held.respond);
    await renderWithdraw();

    await withdraw();
    await flush();
    expect(calls).toEqual([c1("a")]);

    held.open();

    await findDoneDialog();
    expect(calls).toEqual([c1("a"), WITHDRAW]);
  });

  it("토큰 등록이 끝나지 않아도 3초 뒤에는 탈퇴를 요청한다", async () => {
    const held = holdResponse();
    respondRegister(held.respond);
    await renderWithdraw();

    await withdraw();
    await advance(PUSH_TOKEN_CONTROL_TIMEOUT_MS);

    await findDoneDialog();
    expect(calls).toEqual([c1("a"), WITHDRAW]);
    held.open();
  });

  it("탈퇴가 서버 오류로 실패하면 토큰을 다시 등록한다", async () => {
    respondWithdraw(serverError);
    await renderWithdraw();

    await withdraw();

    await waitForCalls([c1("a"), WITHDRAW, c1("a")]);
  });

  it("세션이 끝나 탈퇴가 실패하면 토큰을 다시 등록하지 않는다", async () => {
    respondWithdraw(unauthorized);
    failReissue();
    await renderWithdraw();

    await withdraw();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
    returnToApp();
    await flush();
    expect(calls).toEqual([c1("a"), WITHDRAW]);
  });
});

describe("로그아웃이 끝나기 전", () => {
  it("함께 누른 탈퇴가 먼저 실패해도 토큰을 다시 등록하지 않는다", async () => {
    const held = holdResponse();
    respondLogout(held.respond);
    respondWithdraw(serverError);
    renderScreen(
      <>
        <LogoutButton />
        <WithdrawFlow />
      </>,
    );
    await waitForCalls([c1("a")]);

    await click("로그아웃");
    await waitForCalls([c1("a"), C2, LOGOUT]);
    await click(WITHDRAW_MESSAGES.trigger);
    await click(WITHDRAW_MESSAGES.submit);
    await screen.findByText(WITHDRAW_MESSAGES.serverError);
    returnToApp();
    receiveToken("b");
    await flush();
    expect(calls).toEqual([c1("a"), C2, LOGOUT, WITHDRAW]);

    held.open();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
    returnToApp();
    await flush();
    expect(calls).toEqual([c1("a"), C2, LOGOUT, WITHDRAW]);
  });

  it("탈퇴와 로그아웃이 모두 실패하면 마지막 실패 뒤에 한 번만 다시 등록한다", async () => {
    const opened = Promise.withResolvers<void>();
    respondLogout(async () => {
      await opened.promise;
      return serverError();
    });
    respondWithdraw(serverError);
    renderScreen(
      <>
        <LogoutButton />
        <WithdrawFlow />
      </>,
    );
    await waitForCalls([c1("a")]);

    await click("로그아웃");
    await waitForCalls([c1("a"), C2, LOGOUT]);
    await click(WITHDRAW_MESSAGES.trigger);
    await click(WITHDRAW_MESSAGES.submit);
    await screen.findByText(WITHDRAW_MESSAGES.serverError);
    expect(calls).toEqual([c1("a"), C2, LOGOUT, WITHDRAW]);

    opened.resolve();

    await waitForCalls([c1("a"), C2, LOGOUT, WITHDRAW, c1("a")]);
    await flush();
    expect(calls).toEqual([c1("a"), C2, LOGOUT, WITHDRAW, c1("a")]);
  });

  // cacheComponents는 떠난 화면을 Activity로 숨겼다가 돌아오면 effect를 다시 실행한다.
  const renderInActivity = async () => {
    const tree = (mode: "visible" | "hidden") => (
      <Providers>
        <Activity mode={mode}>
          <FcmTokenRegistrar />
        </Activity>
        <LogoutButton />
      </Providers>
    );
    const { rerender } = render(tree("visible"));
    await waitForCalls([c1("a")]);
    return () => {
      rerender(tree("hidden"));
      rerender(tree("visible"));
    };
  };

  it("다른 화면을 다녀와도 토큰을 다시 등록하지 않는다", async () => {
    const held = holdResponse();
    respondLogout(held.respond);
    const leaveAndReturn = await renderInActivity();
    await click("로그아웃");
    await waitForCalls([c1("a"), C2, LOGOUT]);

    leaveAndReturn();
    await flush();
    expect(calls).toEqual([c1("a"), C2, LOGOUT]);

    held.open();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
    await flush();
    expect(calls).toEqual([c1("a"), C2, LOGOUT]);
  });

  it("다른 화면을 다녀온 뒤 로그아웃이 실패하면 토큰을 다시 등록한다", async () => {
    const opened = Promise.withResolvers<void>();
    respondLogout(async () => {
      await opened.promise;
      return serverError();
    });
    const leaveAndReturn = await renderInActivity();
    await click("로그아웃");
    await waitForCalls([c1("a"), C2, LOGOUT]);
    leaveAndReturn();

    opened.resolve();

    await waitForCalls([c1("a"), C2, LOGOUT, c1("a")]);
  });
});
