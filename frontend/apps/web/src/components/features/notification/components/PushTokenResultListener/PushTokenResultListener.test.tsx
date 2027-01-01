import { render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import {
  getPushTokenResult,
  resetPushTokenStore,
} from "../../utils/pushTokenStore";
import PushTokenResultListener from "./PushTokenResultListener";

const REQUEST_MESSAGE = JSON.stringify({ type: "REQUEST_PUSH_TOKEN" });

const dispatchPushTokenResult = (payload: unknown) =>
  window.dispatchEvent(
    new MessageEvent("message", {
      data: JSON.stringify({ type: "PUSH_TOKEN_RESULT", payload }),
    }),
  );

beforeEach(resetPushTokenStore);

afterEach(() => {
  delete window.ReactNativeWebView;
});

it("앱 안에서 마운트하면 토큰 결과를 한 번 요청한다", () => {
  const postMessage = vi.fn();
  window.ReactNativeWebView = { postMessage };

  const { rerender } = render(<PushTokenResultListener />);
  rerender(<PushTokenResultListener />);

  expect(postMessage).toHaveBeenCalledOnce();
  expect(postMessage).toHaveBeenCalledWith(REQUEST_MESSAGE);
});

it("구독을 켠 뒤에 요청해서 앱이 바로 답해도 놓치지 않는다", () => {
  window.ReactNativeWebView = {
    postMessage: () =>
      dispatchPushTokenResult({ status: "granted", token: "replied" }),
  };

  render(<PushTokenResultListener />);

  expect(getPushTokenResult()).toEqual({ status: "granted", token: "replied" });
});

it("일반 브라우저에서는 오류 없이 뜨고 들어온 결과를 무시한다", () => {
  expect(() => render(<PushTokenResultListener />)).not.toThrow();

  dispatchPushTokenResult({ status: "granted", token: "other-site-token" });

  expect(getPushTokenResult()).toBeNull();
});

it("언마운트하면 결과를 더 받지 않는다", () => {
  window.ReactNativeWebView = { postMessage: vi.fn() };
  const { unmount } = render(<PushTokenResultListener />);
  unmount();

  dispatchPushTokenResult({ status: "denied" });

  expect(getPushTokenResult()).toBeNull();
});
