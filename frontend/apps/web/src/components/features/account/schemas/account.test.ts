import { describe, expect, it } from "vitest";

import {
  memberResponseSchema,
  nicknameSchema,
  sentPraiseVisibilitySchema,
  shareLinkResponseSchema,
  updateProfileRequestSchema,
  updateSentPraiseVisibilityRequestSchema,
  updateSettingsRequestSchema,
} from "./account";

describe("nicknameSchema", () => {
  it.each(["토마", "ab", "12", "가".repeat(10), "토마토 김", "Tomato 12"])(
    "허용: %s",
    (v) => {
      expect(nicknameSchema.safeParse(v).success).toBe(true);
    },
  );

  it.each([
    "토",
    "가".repeat(11),
    "",
    "토마토🍅",
    "토마토!",
    "tomato_1",
    "a.b",
    "ㅋㅋㅋ",
  ])("거부: %s", (v) => {
    expect(nicknameSchema.safeParse(v).success).toBe(false);
  });
});

describe("sentPraiseVisibilitySchema", () => {
  it.each(["ALL", "NAME_ONLY", "PRIVATE"])("허용: %s", (v) => {
    expect(sentPraiseVisibilitySchema.safeParse(v).success).toBe(true);
  });

  it.each(["all", "PUBLIC", ""])("거부: %s", (v) => {
    expect(sentPraiseVisibilitySchema.safeParse(v).success).toBe(false);
  });

  it("요청 스키마는 visibility가 필수다", () => {
    expect(updateSentPraiseVisibilityRequestSchema.safeParse({}).success).toBe(
      false,
    );
    expect(
      updateSentPraiseVisibilityRequestSchema.safeParse({
        visibility: "NAME_ONLY",
      }).success,
    ).toBe(true);
  });
});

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

  it("nullable 컬럼은 null을 허용한다", () => {
    expect(
      memberResponseSchema.safeParse({
        ...member,
        handle: null,
        profileImageUrl: null,
        notificationEnabled: null,
        boardPublic: null,
        profileCompleted: false,
      }).success,
    ).toBe(true);
  });

  it("nickname은 null을 허용하지 않는다", () => {
    expect(
      memberResponseSchema.safeParse({ ...member, nickname: null }).success,
    ).toBe(false);
  });

  it("sentPraiseVisibility가 enum 밖이면 실패한다", () => {
    expect(
      memberResponseSchema.safeParse({
        ...member,
        sentPraiseVisibility: "FRIENDS",
      }).success,
    ).toBe(false);
  });
});

describe("updateProfileRequestSchema", () => {
  it("두 필드 모두 선택이다", () => {
    expect(updateProfileRequestSchema.safeParse({}).success).toBe(true);
    expect(
      updateProfileRequestSchema.safeParse({
        profileImageUrl: "https://example.com/a.png",
      }).success,
    ).toBe(true);
  });

  it("규칙에 맞지 않는 닉네임은 거부한다", () => {
    expect(
      updateProfileRequestSchema.safeParse({ nickname: "토" }).success,
    ).toBe(false);
  });
});

describe("updateSettingsRequestSchema", () => {
  it("일부 필드만 보낼 수 있다", () => {
    expect(
      updateSettingsRequestSchema.safeParse({ boardPublic: false }).success,
    ).toBe(true);
  });

  it("boolean이 아니면 거부한다", () => {
    expect(
      updateSettingsRequestSchema.safeParse({ notificationEnabled: "on" })
        .success,
    ).toBe(false);
  });
});

describe("shareLinkResponseSchema", () => {
  it("url이 없으면 실패한다", () => {
    expect(shareLinkResponseSchema.safeParse({}).success).toBe(false);
  });
});
