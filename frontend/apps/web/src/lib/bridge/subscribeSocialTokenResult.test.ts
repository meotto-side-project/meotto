import { expect, test, vi } from "vitest";

import { subscribeSocialTokenResult } from "./subscribeSocialTokenResult";

const dispatchOnWindow = (data: unknown) =>
  window.dispatchEvent(new MessageEvent("message", { data }));

test("객체 메시지의 payload를 전달한다", () => {
  const listener = vi.fn();
  const unsubscribe = subscribeSocialTokenResult("kakao", listener);

  dispatchOnWindow({
    type: "SOCIAL_TOKEN_RESULT",
    payload: { provider: "kakao", status: "success", token: "kakao-token" },
  });

  expect(listener).toHaveBeenCalledWith({
    provider: "kakao",
    status: "success",
    token: "kakao-token",
  });
  unsubscribe();
});

test("JSON 문자열 메시지도 처리한다", () => {
  const listener = vi.fn();
  const unsubscribe = subscribeSocialTokenResult("apple", listener);

  dispatchOnWindow(
    JSON.stringify({
      type: "SOCIAL_TOKEN_RESULT",
      payload: { provider: "apple", status: "unavailable" },
    }),
  );

  expect(listener).toHaveBeenCalledWith({
    provider: "apple",
    status: "unavailable",
  });
  unsubscribe();
});

test("document로 온 메시지도 처리하고, 버블링돼도 한 번만 전달한다", () => {
  const listener = vi.fn();
  const unsubscribe = subscribeSocialTokenResult("kakao", listener);

  document.dispatchEvent(
    new MessageEvent("message", {
      bubbles: true,
      data: {
        type: "SOCIAL_TOKEN_RESULT",
        payload: { provider: "kakao", status: "cancelled" },
      },
    }),
  );

  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener).toHaveBeenCalledWith({
    provider: "kakao",
    status: "cancelled",
  });
  unsubscribe();
});

test("네이버 결과를 전달한다", () => {
  const listener = vi.fn();
  const unsubscribe = subscribeSocialTokenResult("naver", listener);

  dispatchOnWindow({
    type: "SOCIAL_TOKEN_RESULT",
    payload: { provider: "naver", status: "success", token: "naver-token" },
  });

  expect(listener).toHaveBeenCalledWith({
    provider: "naver",
    status: "success",
    token: "naver-token",
  });
  unsubscribe();
});

test("계약 밖 provider 결과는 네이버 구독에도 전달하지 않는다", () => {
  const listener = vi.fn();
  const unsubscribe = subscribeSocialTokenResult("naver", listener);

  dispatchOnWindow({
    type: "SOCIAL_TOKEN_RESULT",
    payload: { provider: "google", status: "success", token: "google-token" },
  });

  expect(listener).not.toHaveBeenCalled();
  unsubscribe();
});

test("요청한 provider와 다른 결과는 무시한다", () => {
  const listener = vi.fn();
  const unsubscribe = subscribeSocialTokenResult("kakao", listener);

  dispatchOnWindow({
    type: "SOCIAL_TOKEN_RESULT",
    payload: { provider: "apple", status: "success", token: "apple-token" },
  });

  expect(listener).not.toHaveBeenCalled();
  unsubscribe();
});

test.each([
  "not json",
  null,
  { type: "OTHER", payload: { provider: "kakao", status: "cancelled" } },
  { type: "SOCIAL_TOKEN_RESULT", payload: { provider: "kakao" } },
  {
    type: "SOCIAL_TOKEN_RESULT",
    payload: { provider: "kakao", status: "unknown" },
  },
  {
    type: "SOCIAL_TOKEN_RESULT",
    payload: { provider: "google", status: "cancelled" },
  },
  {
    type: "SOCIAL_TOKEN_RESULT",
    payload: { provider: "kakao", status: "success" },
  },
])("형식이 맞지 않으면 무시한다: %j", (data) => {
  const listener = vi.fn();
  const unsubscribe = subscribeSocialTokenResult("kakao", listener);

  dispatchOnWindow(data);

  expect(listener).not.toHaveBeenCalled();
  unsubscribe();
});

test("구독을 해제하면 더 이상 전달하지 않는다", () => {
  const listener = vi.fn();
  const unsubscribe = subscribeSocialTokenResult("kakao", listener);
  unsubscribe();

  dispatchOnWindow({
    type: "SOCIAL_TOKEN_RESULT",
    payload: { provider: "kakao", status: "error" },
  });

  expect(listener).not.toHaveBeenCalled();
});
