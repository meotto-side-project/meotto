import { afterEach, expect, test, vi } from "vitest";

import { AUTH_STATE_BOOTSTRAP_SCRIPT } from "./authStateBootstrapScript";

const runBootstrapScript = () => new Function(AUTH_STATE_BOOTSTRAP_SCRIPT)();

const authStateMessage = (loggedIn: boolean) =>
  JSON.stringify({ type: "AUTH_STATE", payload: { loggedIn } });

afterEach(() => {
  delete window.ReactNativeWebView;
  delete window.__MEOTTO_AUTH_STATE__;
  vi.restoreAllMocks();
});

test("앱 밖이면 리스너를 붙이지 않는다", () => {
  const windowSpy = vi.spyOn(window, "addEventListener");
  const documentSpy = vi.spyOn(document, "addEventListener");

  runBootstrapScript();
  window.dispatchEvent(
    new MessageEvent("message", { data: authStateMessage(true) }),
  );

  expect(windowSpy).not.toHaveBeenCalled();
  expect(documentSpy).not.toHaveBeenCalled();
  expect(window.__MEOTTO_AUTH_STATE__).toBeUndefined();
});

test("앱 안이면 window로 온 마지막 AUTH_STATE 원본을 보관한다", () => {
  window.ReactNativeWebView = { postMessage: vi.fn() };
  runBootstrapScript();

  window.dispatchEvent(
    new MessageEvent("message", { data: authStateMessage(true) }),
  );
  window.dispatchEvent(
    new MessageEvent("message", { data: authStateMessage(false) }),
  );

  expect(window.__MEOTTO_AUTH_STATE__).toBe(authStateMessage(false));
});

test("document로 온 AUTH_STATE도 보관한다", () => {
  window.ReactNativeWebView = { postMessage: vi.fn() };
  runBootstrapScript();

  document.dispatchEvent(
    new MessageEvent("message", { data: authStateMessage(true) }),
  );

  expect(window.__MEOTTO_AUTH_STATE__).toBe(authStateMessage(true));
});

test.each(["not json", null, JSON.stringify({ type: "OTHER" })])(
  "AUTH_STATE가 아니면 보관하지 않고 예외도 없다: %j",
  (data) => {
    window.ReactNativeWebView = { postMessage: vi.fn() };
    runBootstrapScript();

    expect(() =>
      window.dispatchEvent(new MessageEvent("message", { data })),
    ).not.toThrow();
    expect(window.__MEOTTO_AUTH_STATE__).toBeUndefined();
  },
);
