import { act, render } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Providers from "@/app/providers";
import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { NOTIFICATION_ENDPOINTS } from "../../constants/url";
import { PUSH_TOKEN_WAIT_MS } from "../../hooks/useFcmTokenRegistration";
import {
  beginSessionEnd,
  resetFcmRegistrationGate,
  settleSessionEnd,
} from "../../utils/fcmRegistrationGate";
import {
  resetPushTokenStore,
  setPushTokenResult,
} from "../../utils/pushTokenStore";
import FcmTokenRegistrar from "./FcmTokenRegistrar";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/",
}));

type Deferred = { promise: Promise<void>; resolve: () => void };

const deferred = (): Deferred => {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

let bodies: unknown[];

const captureRegistrations = (
  respond: () => Promise<Response> | Response = () =>
    new HttpResponse(null, { status: 204 }),
) =>
  server.use(
    http.post(apiUrl(NOTIFICATION_ENDPOINTS.fcmToken), async ({ request }) => {
      bodies.push(await request.json());
      return respond();
    }),
  );

const enterNativeApp = () => {
  window.ReactNativeWebView = { postMessage: vi.fn() };
};

const dispatchPushTokenResult = (payload: unknown) =>
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: JSON.stringify({ type: "PUSH_TOKEN_RESULT", payload }),
      }),
    );
  });

const changeVisibility = (state: DocumentVisibilityState) => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
};

const renderInProviders = (node: ReactNode) =>
  render(<Providers>{node}</Providers>);

const expectBodies = (expected: unknown[]) =>
  vi.waitFor(() => expect(bodies).toEqual(expected));

// 늦게 와야 할 요청이 실제로 없는지 보려면 응답이 처리될 시간을 충분히 흘려야 한다.
const flush = () => act(() => vi.advanceTimersByTimeAsync(100));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  resetPushTokenStore();
  resetFcmRegistrationGate();
  bodies = [];
  captureRegistrations();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete window.ReactNativeWebView;
});

describe("일반 브라우저", () => {
  it("마운트 즉시 fcmToken null로 C-1을 1회 부른다", async () => {
    renderInProviders(<FcmTokenRegistrar />);

    await expectBodies([{ fcmToken: null }]);
    await act(() => vi.advanceTimersByTimeAsync(PUSH_TOKEN_WAIT_MS * 2));
    expect(bodies).toEqual([{ fcmToken: null }]);
  });
});

describe("앱 안", () => {
  beforeEach(enterNativeApp);

  it("메모에 granted가 있으면 기다리지 않고 토큰을 실어 부른다", async () => {
    setPushTokenResult({ status: "granted", token: "memo-token" });

    renderInProviders(<FcmTokenRegistrar />);

    await expectBodies([{ fcmToken: "memo-token" }]);
    await act(() => vi.advanceTimersByTimeAsync(PUSH_TOKEN_WAIT_MS * 2));
    expect(bodies).toEqual([{ fcmToken: "memo-token" }]);
  });

  it("기다리는 중 denied 메시지가 오면 fcmToken null로 1회 부른다", async () => {
    renderInProviders(<FcmTokenRegistrar />);
    await flush();
    expect(bodies).toEqual([]);

    dispatchPushTokenResult({ status: "denied" });

    await expectBodies([{ fcmToken: null }]);
    await act(() => vi.advanceTimersByTimeAsync(PUSH_TOKEN_WAIT_MS * 2));
    expect(bodies).toEqual([{ fcmToken: null }]);
  });

  it("기다리는 중 granted 메시지가 오면 그 토큰으로 1회 부른다", async () => {
    renderInProviders(<FcmTokenRegistrar />);

    dispatchPushTokenResult({ status: "granted", token: "in-time" });

    await expectBodies([{ fcmToken: "in-time" }]);
    await act(() => vi.advanceTimersByTimeAsync(PUSH_TOKEN_WAIT_MS * 2));
    expect(bodies).toEqual([{ fcmToken: "in-time" }]);
  });

  it("메시지가 없으면 3초 전엔 부르지 않고 3초 뒤 null로 부른다", async () => {
    renderInProviders(<FcmTokenRegistrar />);

    await act(() => vi.advanceTimersByTimeAsync(PUSH_TOKEN_WAIT_MS - 1));
    expect(bodies).toEqual([]);

    await act(() => vi.advanceTimersByTimeAsync(1));
    await expectBodies([{ fcmToken: null }]);
  });

  it("3초 뒤 granted가 늦게 오면 토큰을 실어 한 번 더 부른다", async () => {
    renderInProviders(<FcmTokenRegistrar />);
    await act(() => vi.advanceTimersByTimeAsync(PUSH_TOKEN_WAIT_MS));
    await expectBodies([{ fcmToken: null }]);

    dispatchPushTokenResult({ status: "granted", token: "late-token" });

    await expectBodies([{ fcmToken: null }, { fcmToken: "late-token" }]);
  });

  it.each([{ status: "denied" }, { status: "unavailable" }])(
    "첫 호출 뒤 앱이 $status 결과를 다시 보내면 null로 다시 부른다",
    async (payload) => {
      renderInProviders(<FcmTokenRegistrar />);
      dispatchPushTokenResult(payload);
      await expectBodies([{ fcmToken: null }]);
      await flush();

      dispatchPushTokenResult(payload);

      await expectBodies([{ fcmToken: null }, { fcmToken: null }]);
    },
  );

  it("첫 호출 뒤 앱이 같은 토큰을 다시 보내면 그 토큰으로 다시 부른다", async () => {
    renderInProviders(<FcmTokenRegistrar />);
    dispatchPushTokenResult({ status: "granted", token: "same-token" });
    await expectBodies([{ fcmToken: "same-token" }]);
    await flush();

    dispatchPushTokenResult({ status: "granted", token: "same-token" });

    await expectBodies([
      { fcmToken: "same-token" },
      { fcmToken: "same-token" },
    ]);
  });

  it("복귀 때 visible과 앱의 재전송이 겹치면 한 번만 부른다", async () => {
    setPushTokenResult({ status: "granted", token: "same-token" });
    renderInProviders(<FcmTokenRegistrar />);
    await expectBodies([{ fcmToken: "same-token" }]);
    await flush();
    const pending = deferred();
    captureRegistrations(async () => {
      await pending.promise;
      return new HttpResponse(null, { status: 204 });
    });

    changeVisibility("visible");
    dispatchPushTokenResult({ status: "granted", token: "same-token" });
    pending.resolve();
    await flush();

    expect(bodies).toEqual([
      { fcmToken: "same-token" },
      { fcmToken: "same-token" },
    ]);
  });

  it("앞 요청이 진행 중일 때 늦게 온 granted는 끝난 뒤 보낸다", async () => {
    const pending = deferred();
    captureRegistrations(async () => {
      await pending.promise;
      return new HttpResponse(null, { status: 204 });
    });
    renderInProviders(<FcmTokenRegistrar />);
    await act(() => vi.advanceTimersByTimeAsync(PUSH_TOKEN_WAIT_MS));
    await expectBodies([{ fcmToken: null }]);

    dispatchPushTokenResult({ status: "granted", token: "late-token" });
    await flush();
    expect(bodies).toEqual([{ fcmToken: null }]);

    pending.resolve();

    await expectBodies([{ fcmToken: null }, { fcmToken: "late-token" }]);
  });

  it("진행 중인 토큰이 최신으로 다시 오면 그사이 온 옛 토큰은 보내지 않는다", async () => {
    const pending = deferred();
    captureRegistrations(async () => {
      await pending.promise;
      return new HttpResponse(null, { status: 204 });
    });
    renderInProviders(<FcmTokenRegistrar />);
    dispatchPushTokenResult({ status: "granted", token: "token-a" });
    await expectBodies([{ fcmToken: "token-a" }]);

    dispatchPushTokenResult({ status: "granted", token: "token-b" });
    dispatchPushTokenResult({ status: "granted", token: "token-a" });
    pending.resolve();
    await flush();

    expect(bodies).toEqual([{ fcmToken: "token-a" }]);
  });
});

describe("포그라운드 복귀", () => {
  it("visible이 되면 메모된 토큰을 실어 다시 부른다", async () => {
    enterNativeApp();
    setPushTokenResult({ status: "granted", token: "memo-token" });
    renderInProviders(<FcmTokenRegistrar />);
    await expectBodies([{ fcmToken: "memo-token" }]);

    changeVisibility("visible");

    await expectBodies([
      { fcmToken: "memo-token" },
      { fcmToken: "memo-token" },
    ]);
  });

  it("일반 브라우저에서 visible이 되면 null로 다시 부른다", async () => {
    renderInProviders(<FcmTokenRegistrar />);
    await expectBodies([{ fcmToken: null }]);

    changeVisibility("visible");

    await expectBodies([{ fcmToken: null }, { fcmToken: null }]);
  });

  it("hidden이 되면 부르지 않는다", async () => {
    renderInProviders(<FcmTokenRegistrar />);
    await expectBodies([{ fcmToken: null }]);

    changeVisibility("hidden");
    await flush();

    expect(bodies).toEqual([{ fcmToken: null }]);
  });

  it("요청이 진행 중이면 visible이 여러 번 와도 겹쳐 부르지 않는다", async () => {
    const pending = deferred();
    captureRegistrations(async () => {
      await pending.promise;
      return new HttpResponse(null, { status: 204 });
    });
    renderInProviders(<FcmTokenRegistrar />);
    await expectBodies([{ fcmToken: null }]);

    changeVisibility("visible");
    changeVisibility("visible");
    await flush();
    expect(bodies).toEqual([{ fcmToken: null }]);

    pending.resolve();
    await flush();
    expect(bodies).toEqual([{ fcmToken: null }]);

    changeVisibility("visible");
    await expectBodies([{ fcmToken: null }, { fcmToken: null }]);
  });

  it("언마운트하면 visible이 와도 부르지 않는다", async () => {
    const { unmount } = renderInProviders(<FcmTokenRegistrar />);
    await expectBodies([{ fcmToken: null }]);

    unmount();
    changeVisibility("visible");
    await flush();

    expect(bodies).toEqual([{ fcmToken: null }]);
  });

  it("앱에서 기다리는 중 언마운트하면 3초가 지나도 부르지 않는다", async () => {
    enterNativeApp();
    const { unmount } = renderInProviders(<FcmTokenRegistrar />);

    unmount();
    await act(() => vi.advanceTimersByTimeAsync(PUSH_TOKEN_WAIT_MS * 2));

    expect(bodies).toEqual([]);
  });
});

describe("등록이 막힌 동안", () => {
  beforeEach(enterNativeApp);

  it("다시 로그인해 새로 마운트되면 막힌 것이 풀려 다시 등록한다", async () => {
    setPushTokenResult({ status: "granted", token: "memo-token" });
    const { rerender } = renderInProviders(<FcmTokenRegistrar />);
    await expectBodies([{ fcmToken: "memo-token" }]);
    beginSessionEnd();
    settleSessionEnd(true);
    rerender(<Providers>{null}</Providers>);

    rerender(
      <Providers>
        <FcmTokenRegistrar />
      </Providers>,
    );

    await expectBodies([
      { fcmToken: "memo-token" },
      { fcmToken: "memo-token" },
    ]);
  });

  it("첫 호출을 기다리던 3초가 지나도 부르지 않고, 풀리면 한 번 부른다", async () => {
    renderInProviders(<FcmTokenRegistrar />);
    beginSessionEnd();
    await act(() => vi.advanceTimersByTimeAsync(PUSH_TOKEN_WAIT_MS * 2));
    expect(bodies).toEqual([]);

    act(() => settleSessionEnd(false));

    await expectBodies([{ fcmToken: null }]);
  });

  it("첫 호출 전에 풀리면 바로 부르지 않고 앱의 결과를 기다린다", async () => {
    renderInProviders(<FcmTokenRegistrar />);
    beginSessionEnd();

    act(() => settleSessionEnd(false));
    await flush();
    expect(bodies).toEqual([]);

    dispatchPushTokenResult({ status: "granted", token: "in-time" });
    await expectBodies([{ fcmToken: "in-time" }]);
  });
});

describe("실패", () => {
  it("실패해도 화면에 아무것도 표시하지 않고 재시도하지 않으며, 다음 visible 때 다시 부른다", async () => {
    const consoleError = vi.spyOn(console, "error");
    captureRegistrations(() =>
      HttpResponse.json(
        { name: "INTERNAL_SERVER_ERROR", message: "error" },
        { status: 500 },
      ),
    );
    const { container } = renderInProviders(<FcmTokenRegistrar />);
    await expectBodies([{ fcmToken: null }]);

    await act(() => vi.advanceTimersByTimeAsync(PUSH_TOKEN_WAIT_MS * 10));
    expect(bodies).toEqual([{ fcmToken: null }]);
    expect(container).toBeEmptyDOMElement();
    expect(consoleError).not.toHaveBeenCalled();

    changeVisibility("visible");
    await expectBodies([{ fcmToken: null }, { fcmToken: null }]);
  });
});

describe("Providers 메모", () => {
  it("등록 컴포넌트가 뜨기 전에 온 PUSH_TOKEN_RESULT를 나중에 마운트될 때 쓴다", async () => {
    enterNativeApp();
    const { rerender } = renderInProviders(null);

    dispatchPushTokenResult({ status: "granted", token: "early-token" });
    await flush();
    expect(bodies).toEqual([]);

    rerender(
      <Providers>
        <FcmTokenRegistrar />
      </Providers>,
    );

    await expectBodies([{ fcmToken: "early-token" }]);
  });
});
