import { describe, expect, it } from "vitest";

import {
  addFriendRequestSchema,
  friendListResponseSchema,
  friendProfileResponseSchema,
  friendSearchResponseSchema,
} from "./friends";

const member = {
  id: 2,
  nickname: "김지운",
  handle: "jiwoon",
  profileImageUrl: "https://example.com/a.png",
};

describe("friendSearchResponseSchema (C-1)", () => {
  it("계약 필드 배열을 파싱한다", () => {
    const body = [{ ...member, isFriend: true }];

    expect(friendSearchResponseSchema.parse(body)).toEqual(body);
  });

  it("빈 배열을 허용한다", () => {
    expect(friendSearchResponseSchema.parse([])).toEqual([]);
  });

  it("isFriend가 없으면 실패한다", () => {
    expect(friendSearchResponseSchema.safeParse([member]).success).toBe(false);
  });

  it("handle과 profileImageUrl은 null을 허용한다", () => {
    expect(
      friendSearchResponseSchema.safeParse([
        { ...member, handle: null, profileImageUrl: null, isFriend: false },
      ]).success,
    ).toBe(true);
  });
});

describe("friendListResponseSchema (C-3)", () => {
  it("계약 필드 배열을 파싱한다", () => {
    expect(friendListResponseSchema.parse([member])).toEqual([member]);
  });

  it("계약에 없는 필드는 결과에서 버린다", () => {
    expect(
      friendListResponseSchema.parse([{ ...member, isFriend: true }]),
    ).toEqual([member]);
  });

  it("nickname이 null이면 실패한다", () => {
    expect(
      friendListResponseSchema.safeParse([{ ...member, nickname: null }])
        .success,
    ).toBe(false);
  });

  it("id가 정수가 아니면 실패한다", () => {
    expect(
      friendListResponseSchema.safeParse([{ ...member, id: "2" }]).success,
    ).toBe(false);
  });
});

describe("friendProfileResponseSchema (C-4)", () => {
  it("계약 필드를 파싱한다", () => {
    const body = { ...member, isFriend: false };

    expect(friendProfileResponseSchema.parse(body)).toEqual(body);
  });

  it("isFriend가 boolean이 아니면 실패한다", () => {
    expect(
      friendProfileResponseSchema.safeParse({ ...member, isFriend: "true" })
        .success,
    ).toBe(false);
  });
});

describe("addFriendRequestSchema (C-2)", () => {
  it("양의 정수 friendId를 허용한다", () => {
    expect(addFriendRequestSchema.parse({ friendId: 3 })).toEqual({
      friendId: 3,
    });
  });

  it.each([
    ["누락", {}],
    ["0", { friendId: 0 }],
    ["음수", { friendId: -1 }],
    ["소수", { friendId: 1.5 }],
    ["문자열", { friendId: "3" }],
  ])("friendId가 %s면 거부한다", (_case, body) => {
    expect(addFriendRequestSchema.safeParse(body).success).toBe(false);
  });
});
