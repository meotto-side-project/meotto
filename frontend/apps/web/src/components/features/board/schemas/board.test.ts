import { describe, expect, it } from "vitest";

import {
  badgesResponseSchema,
  boardFriendsResponseSchema,
  boardStampDetailSchema,
  boardStampsResponseSchema,
  topKeywordsResponseSchema,
} from "./board";

const stamp = {
  id: 1,
  senderNickname: "김지운",
  read: false,
  createdAt: "2026-12-01T00:00:00",
};

describe("boardStampsResponseSchema (C-1)", () => {
  it("PageResponse 형태를 통과시킨다", () => {
    const body = { content: [stamp], totalCount: 27, page: 0, size: 15 };

    expect(boardStampsResponseSchema.parse(body)).toEqual(body);
  });

  it("senderNickname null을 허용한다", () => {
    const body = {
      content: [{ ...stamp, senderNickname: null }],
      totalCount: 1,
      page: 0,
      size: 15,
    };

    expect(boardStampsResponseSchema.safeParse(body).success).toBe(true);
  });

  it("totalCount가 없거나 배열 응답이면 거부한다", () => {
    expect(
      boardStampsResponseSchema.safeParse({ content: [], page: 0, size: 15 })
        .success,
    ).toBe(false);
    expect(boardStampsResponseSchema.safeParse([stamp]).success).toBe(false);
  });

  it("read가 boolean이 아니면 거부한다", () => {
    const body = {
      content: [{ ...stamp, read: "false" }],
      totalCount: 1,
      page: 0,
      size: 15,
    };

    expect(boardStampsResponseSchema.safeParse(body).success).toBe(false);
  });
});

describe("boardStampDetailSchema (C-2)", () => {
  const detail = {
    id: 1,
    senderNickname: null,
    keywords: [],
    message: null,
    createdAt: "2026-12-01T00:00:00",
  };

  it("빈 keywords와 null message, null senderNickname을 허용한다", () => {
    expect(boardStampDetailSchema.safeParse(detail).success).toBe(true);
  });

  it("keywords가 문자열 배열이 아니면 거부한다", () => {
    expect(
      boardStampDetailSchema.safeParse({ ...detail, keywords: "칭찬" }).success,
    ).toBe(false);
  });
});

describe("topKeywordsResponseSchema (C-3)", () => {
  it("keyword와 count 배열을 통과시킨다", () => {
    expect(
      topKeywordsResponseSchema.safeParse([{ keyword: "다정함", count: 3 }])
        .success,
    ).toBe(true);
  });

  it("count가 없으면 거부한다", () => {
    expect(
      topKeywordsResponseSchema.safeParse([{ keyword: "다정함" }]).success,
    ).toBe(false);
  });
});

describe("boardFriendsResponseSchema (C-4)", () => {
  const friend = {
    friendId: 2,
    nickname: "이토마",
    profileImageUrl: null,
    exchangeCount: 16,
  };

  it("profileImageUrl null을 허용한다", () => {
    expect(boardFriendsResponseSchema.safeParse([friend]).success).toBe(true);
  });

  it("exchangeCount가 없으면 거부한다", () => {
    expect(
      boardFriendsResponseSchema.safeParse([
        { ...friend, exchangeCount: undefined },
      ]).success,
    ).toBe(false);
  });
});

describe("badgesResponseSchema (C-5)", () => {
  it("badgeType과 acquired 배열을 통과시킨다", () => {
    expect(
      badgesResponseSchema.safeParse([
        { badgeType: "FRIEND_1", acquired: true },
      ]).success,
    ).toBe(true);
  });

  it("acquired가 없으면 거부한다", () => {
    expect(
      badgesResponseSchema.safeParse([{ badgeType: "FRIEND_1" }]).success,
    ).toBe(false);
  });
});
