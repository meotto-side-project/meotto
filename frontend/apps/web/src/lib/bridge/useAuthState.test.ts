import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { AUTH_STATE_BOOTSTRAP_SCRIPT } from "./authStateBootstrapScript";

const loadUseAuthState = async () =>
  (await import("./useAuthState")).useAuthState;

const authStateMessage = (loggedIn: boolean) => ({
  type: "AUTH_STATE",
  payload: { loggedIn },
});

const dispatchOnWindow = (data: unknown) =>
  act(() => {
    window.dispatchEvent(new MessageEvent("message", { data }));
  });

const enterApp = () => {
  window.ReactNativeWebView = { postMessage: vi.fn() };
};

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  delete window.ReactNativeWebView;
  delete window.__MEOTTO_AUTH_STATE__;
  vi.restoreAllMocks();
});

test("앱 밖이면 outside-app이고 리스너를 붙이지 않는다", async () => {
  const windowSpy = vi.spyOn(window, "addEventListener");
  const documentSpy = vi.spyOn(document, "addEventListener");
  const useAuthState = await loadUseAuthState();

  const { result } = renderHook(() => useAuthState());
  dispatchOnWindow(JSON.stringify(authStateMessage(true)));

  expect(result.current).toBe("outside-app");
  expect(windowSpy).not.toHaveBeenCalledWith("message", expect.anything());
  expect(documentSpy).not.toHaveBeenCalledWith("message", expect.anything());
});

test("앱 안에서 메시지를 받기 전이면 pending이다", async () => {
  enterApp();
  const useAuthState = await loadUseAuthState();

  const { result } = renderHook(() => useAuthState());

  expect(result.current).toBe("pending");
});

test.each([
  [true, "loggedIn"],
  [false, "loggedOut"],
])("loggedIn이 %s인 AUTH_STATE를 받으면 %s가 된다", async (loggedIn, state) => {
  enterApp();
  const useAuthState = await loadUseAuthState();
  const { result } = renderHook(() => useAuthState());

  dispatchOnWindow(JSON.stringify(authStateMessage(loggedIn)));

  expect(result.current).toBe(state);
});

test("객체로 온 AUTH_STATE도 반영한다", async () => {
  enterApp();
  const useAuthState = await loadUseAuthState();
  const { result } = renderHook(() => useAuthState());

  dispatchOnWindow(authStateMessage(true));

  expect(result.current).toBe("loggedIn");
});

test("인라인 스크립트가 먼저 보관한 값을 읽어 반영한다", async () => {
  enterApp();
  new Function(AUTH_STATE_BOOTSTRAP_SCRIPT)();
  window.dispatchEvent(
    new MessageEvent("message", {
      data: JSON.stringify(authStateMessage(false)),
    }),
  );
  const useAuthState = await loadUseAuthState();

  const { result } = renderHook(() => useAuthState());

  expect(result.current).toBe("loggedOut");
});

test("보관된 값이 형식에 맞지 않으면 pending이다", async () => {
  enterApp();
  window.__MEOTTO_AUTH_STATE__ = JSON.stringify({
    type: "AUTH_STATE",
    payload: { loggedIn: "yes" },
  });
  const useAuthState = await loadUseAuthState();

  const { result } = renderHook(() => useAuthState());

  expect(result.current).toBe("pending");
});

test.each([
  "not json",
  null,
  { type: "OTHER", payload: { loggedIn: true } },
  { type: "AUTH_STATE", payload: { loggedIn: "true" } },
  { type: "AUTH_STATE" },
])("형식이 맞지 않으면 무시한다: %j", async (data) => {
  enterApp();
  const useAuthState = await loadUseAuthState();
  const { result } = renderHook(() => useAuthState());

  expect(() => dispatchOnWindow(data)).not.toThrow();
  expect(result.current).toBe("pending");
});

test("잘못된 메시지는 이미 받은 값을 바꾸지 않는다", async () => {
  enterApp();
  const useAuthState = await loadUseAuthState();
  const { result } = renderHook(() => useAuthState());

  dispatchOnWindow(authStateMessage(true));
  dispatchOnWindow({ type: "AUTH_STATE", payload: {} });

  expect(result.current).toBe("loggedIn");
});

test("document로 온 메시지도 반영한다", async () => {
  enterApp();
  const useAuthState = await loadUseAuthState();
  const { result } = renderHook(() => useAuthState());

  act(() => {
    document.dispatchEvent(
      new MessageEvent("message", {
        bubbles: true,
        data: JSON.stringify(authStateMessage(true)),
      }),
    );
  });

  expect(result.current).toBe("loggedIn");
});

test("구독이 모두 해제되면 리스너를 뗀다", async () => {
  enterApp();
  const windowSpy = vi.spyOn(window, "removeEventListener");
  const documentSpy = vi.spyOn(document, "removeEventListener");
  const useAuthState = await loadUseAuthState();

  const { unmount } = renderHook(() => useAuthState());
  unmount();

  expect(windowSpy).toHaveBeenCalledWith("message", expect.any(Function));
  expect(documentSpy).toHaveBeenCalledWith("message", expect.any(Function));
});
