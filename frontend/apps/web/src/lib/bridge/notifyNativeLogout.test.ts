import { afterEach, expect, test, vi } from "vitest";

import { notifyNativeLogout } from "./notifyNativeLogout";

afterEach(() => {
  delete window.ReactNativeWebView;
});

test("웹뷰 안이면 AUTH_LOGOUT을 payload 없이 보낸다", () => {
  const postMessage = vi.fn();
  window.ReactNativeWebView = { postMessage };

  notifyNativeLogout();

  expect(postMessage).toHaveBeenCalledOnce();
  expect(postMessage).toHaveBeenCalledWith(
    JSON.stringify({ type: "AUTH_LOGOUT" }),
  );
});

test("일반 브라우저면 아무 일도 하지 않는다", () => {
  expect(() => notifyNativeLogout()).not.toThrow();
});
