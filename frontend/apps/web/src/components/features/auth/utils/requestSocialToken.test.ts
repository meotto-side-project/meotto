import { afterEach, expect, test, vi } from "vitest";

import { requestSocialToken } from "./requestSocialToken";

const sendResult = (payload: unknown) =>
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { type: "SOCIAL_TOKEN_RESULT", payload },
    }),
  );

afterEach(() => {
  delete window.ReactNativeWebView;
});

test("REQUEST_SOCIAL_TOKEN을 보내고 같은 provider 결과로 끝난다", async () => {
  const postMessage = vi.fn();
  window.ReactNativeWebView = { postMessage };

  const result = requestSocialToken("kakao", new AbortController().signal);

  expect(postMessage).toHaveBeenCalledWith(
    JSON.stringify({
      type: "REQUEST_SOCIAL_TOKEN",
      payload: { provider: "kakao" },
    }),
  );
  sendResult({ provider: "apple", status: "success", token: "other" });
  sendResult({ provider: "kakao", status: "success", token: "kakao-token" });

  await expect(result).resolves.toEqual({
    provider: "kakao",
    status: "success",
    token: "kakao-token",
  });
});

test("중단하면 실패로 끝나고 이후 결과를 받지 않는다", async () => {
  window.ReactNativeWebView = { postMessage: vi.fn() };
  const controller = new AbortController();

  const result = requestSocialToken("apple", controller.signal);
  controller.abort();
  sendResult({ provider: "apple", status: "success", token: "late" });

  await expect(result).rejects.toMatchObject({ name: "AbortError" });
});
