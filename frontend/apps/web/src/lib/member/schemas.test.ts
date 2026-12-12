import { describe, expect, it } from "vitest";

import { memberResponseSchema } from "./schemas";

describe("memberResponseSchema", () => {
  const member = {
    id: 1,
    nickname: "토마토",
    handle: "tomato_1",
    profileImageUrl: "https://example.com/a.png",
    notificationEnabled: true,
    boardPublic: true,
    sentPraiseVisibility: "ALL",
    profileCompleted: true,
  };

  it("계약 필드를 파싱한다", () => {
    expect(memberResponseSchema.parse(member)).toEqual(member);
  });

  it("가입 직후 응답(handle, 사진, 설정 값이 모두 null)을 허용한다", () => {
    const justSignedUp = {
      ...member,
      handle: null,
      profileImageUrl: null,
      notificationEnabled: null,
      boardPublic: null,
      profileCompleted: false,
    };

    expect(memberResponseSchema.parse(justSignedUp)).toEqual(justSignedUp);
  });

  it("nickname은 null을 허용하지 않는다", () => {
    expect(
      memberResponseSchema.safeParse({ ...member, nickname: null }).success,
    ).toBe(false);
  });

  it("sentPraiseVisibility가 enum 밖이면 실패한다", () => {
    expect(
      memberResponseSchema.safeParse({ ...member, sentPraiseVisibility: "X" })
        .success,
    ).toBe(false);
  });
});
