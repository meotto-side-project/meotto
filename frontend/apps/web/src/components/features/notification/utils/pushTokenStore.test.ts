import { afterEach, beforeEach, expect, test, vi } from "vitest";

import {
  getPushTokenResult,
  listenPushTokenResult,
  resetPushTokenStore,
  setPushTokenResult,
  subscribePushTokenStore,
} from "./pushTokenStore";

const dispatchPushTokenResult = (payload: unknown) =>
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { type: "PUSH_TOKEN_RESULT", payload },
    }),
  );

beforeEach(() => {
  resetPushTokenStore();
  window.ReactNativeWebView = { postMessage: vi.fn() };
});

afterEach(() => {
  delete window.ReactNativeWebView;
});

test("처음에는 결과가 없다", () => {
  expect(getPushTokenResult()).toBeNull();
});

test("결과를 저장하면 구독자에게 알리고 마지막 값을 돌려준다", () => {
  const listener = vi.fn();
  const unsubscribe = subscribePushTokenStore(listener);

  setPushTokenResult({ status: "denied" });
  setPushTokenResult({ status: "granted", token: "t" });

  expect(listener).toHaveBeenCalledTimes(2);
  expect(getPushTokenResult()).toEqual({ status: "granted", token: "t" });
  unsubscribe();
});

test("구독을 해제하면 더 이상 알리지 않는다", () => {
  const listener = vi.fn();
  subscribePushTokenStore(listener)();

  setPushTokenResult({ status: "denied" });

  expect(listener).not.toHaveBeenCalled();
});

test("네이티브 메시지를 받아 저장하고, 해제 후에는 저장하지 않는다", () => {
  const stop = listenPushTokenResult();

  dispatchPushTokenResult({ status: "granted", token: "from-native" });
  expect(getPushTokenResult()).toEqual({
    status: "granted",
    token: "from-native",
  });

  stop();
  dispatchPushTokenResult({ status: "denied" });
  expect(getPushTokenResult()).toEqual({
    status: "granted",
    token: "from-native",
  });
});

test("형식이 틀린 메시지는 저장하지 않는다", () => {
  const stop = listenPushTokenResult();

  dispatchPushTokenResult({ status: "granted" });

  expect(getPushTokenResult()).toBeNull();
  stop();
});
