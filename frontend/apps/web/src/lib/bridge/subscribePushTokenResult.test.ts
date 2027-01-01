import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { subscribePushTokenResult } from "./subscribePushTokenResult";

const dispatchOnWindow = (data: unknown) =>
  window.dispatchEvent(new MessageEvent("message", { data }));

beforeEach(() => {
  window.ReactNativeWebView = { postMessage: vi.fn() };
});

afterEach(() => {
  delete window.ReactNativeWebView;
});

test("객체 메시지의 payload를 전달한다", () => {
  const listener = vi.fn();
  const unsubscribe = subscribePushTokenResult(listener);

  dispatchOnWindow({
    type: "PUSH_TOKEN_RESULT",
    payload: { status: "granted", token: "fcm-token" },
  });

  expect(listener).toHaveBeenCalledOnce();
  expect(listener).toHaveBeenCalledWith({
    status: "granted",
    token: "fcm-token",
  });
  unsubscribe();
});

test("JSON 문자열 메시지도 처리한다", () => {
  const listener = vi.fn();
  const unsubscribe = subscribePushTokenResult(listener);

  dispatchOnWindow(
    JSON.stringify({
      type: "PUSH_TOKEN_RESULT",
      payload: { status: "unavailable" },
    }),
  );

  expect(listener).toHaveBeenCalledWith({ status: "unavailable" });
  unsubscribe();
});

test("document로 온 메시지도 처리하고, 버블링돼도 한 번만 전달한다", () => {
  const listener = vi.fn();
  const unsubscribe = subscribePushTokenResult(listener);

  document.dispatchEvent(
    new MessageEvent("message", {
      bubbles: true,
      data: { type: "PUSH_TOKEN_RESULT", payload: { status: "denied" } },
    }),
  );

  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener).toHaveBeenCalledWith({ status: "denied" });
  unsubscribe();
});

test.each([
  "not json",
  null,
  { type: "OTHER", payload: { status: "denied" } },
  { type: "PUSH_TOKEN_RESULT", payload: { status: "unknown" } },
  { type: "PUSH_TOKEN_RESULT", payload: { status: "granted" } },
  { type: "PUSH_TOKEN_RESULT", payload: { status: "granted", token: 123 } },
  { type: "PUSH_TOKEN_RESULT" },
])("형식이 맞지 않으면 무시한다: %j", (data) => {
  const listener = vi.fn();
  const unsubscribe = subscribePushTokenResult(listener);

  dispatchOnWindow(data);

  expect(listener).not.toHaveBeenCalled();
  unsubscribe();
});

test("앱이 아니면 형식이 맞는 메시지도 무시한다", () => {
  delete window.ReactNativeWebView;
  const listener = vi.fn();
  const unsubscribe = subscribePushTokenResult(listener);

  dispatchOnWindow({
    type: "PUSH_TOKEN_RESULT",
    payload: { status: "granted", token: "other-site-token" },
  });

  expect(listener).not.toHaveBeenCalled();
  unsubscribe();
});

test("구독을 해제하면 더 이상 전달하지 않는다", () => {
  const listener = vi.fn();
  const unsubscribe = subscribePushTokenResult(listener);
  unsubscribe();

  dispatchOnWindow({
    type: "PUSH_TOKEN_RESULT",
    payload: { status: "denied" },
  });

  expect(listener).not.toHaveBeenCalled();
});
