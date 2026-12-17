import {
  isCancelledError,
  toErrorResult,
} from "@/components/features/webview/utils/socialTokenResult";

describe("isCancelledError", () => {
  it.each([
    "user cancelled login",
    "KakaoTalk login canceled",
    "User denied access",
    "access_denied",
  ])("취소 메시지 %s 는 true다", (message) => {
    expect(isCancelledError(new Error(message))).toBe(true);
  });

  it("message만 가진 객체도 판별한다", () => {
    expect(isCancelledError({ message: "User denied access" })).toBe(true);
  });

  it("그 밖의 인증 실패는 false다", () => {
    expect(isCancelledError(new Error("invalid_client"))).toBe(false);
    expect(isCancelledError(new Error("network error"))).toBe(false);
  });

  it("message가 없으면 false다", () => {
    expect(isCancelledError(undefined)).toBe(false);
    expect(isCancelledError("cancel")).toBe(false);
  });
});

describe("toErrorResult", () => {
  it("취소는 cancelled로 바꾼다", () => {
    expect(toErrorResult("kakao", new Error("User denied access"))).toEqual({
      provider: "kakao",
      status: "cancelled",
    });
  });

  it("그 밖의 실패는 error로 바꾼다", () => {
    expect(toErrorResult("kakao", new Error("invalid_client"))).toEqual({
      provider: "kakao",
      status: "error",
    });
  });
});
