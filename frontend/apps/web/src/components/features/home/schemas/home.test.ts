import { describe, expect, it } from "vitest";

import {
  homeGuestResponseSchema,
  homeStatusResponseSchema,
  newLettersResponseSchema,
  readNewLettersRequestSchema,
} from "./home";

const shelf = {
  id: 1,
  displayName: "김지운",
  read: false,
  createdAt: "2026-12-17T10:00:00",
};

describe("homeStatusResponseSchema (C-1)", () => {
  const body = {
    newLetterCount: 2,
    month: 12,
    stampCount: 3,
    shelves: [shelf, { ...shelf, id: 2, displayName: null, read: true }],
  };

  it("계약 필드를 파싱하고 displayName null을 허용한다", () => {
    expect(homeStatusResponseSchema.parse(body)).toEqual(body);
  });

  it("빈 선반을 허용한다", () => {
    const empty = { ...body, newLetterCount: 0, stampCount: 0, shelves: [] };

    expect(homeStatusResponseSchema.parse(empty)).toEqual(empty);
  });

  it("newLetterCount가 없으면 실패한다", () => {
    const rest: Record<string, unknown> = { ...body };
    delete rest.newLetterCount;

    expect(homeStatusResponseSchema.safeParse(rest).success).toBe(false);
  });

  it("shelves의 read가 boolean이 아니면 실패한다", () => {
    const bad = { ...body, shelves: [{ ...shelf, read: "no" }] };

    expect(homeStatusResponseSchema.safeParse(bad).success).toBe(false);
  });
});

describe("newLettersResponseSchema (C-2)", () => {
  const letter = {
    id: 1,
    senderId: 5,
    displayName: "김지운",
    keywords: ["고마워"],
    message: "고마워요",
    createdAt: "2026-12-17T10:00:00",
  };

  it("회원 발신 편지를 파싱한다", () => {
    expect(newLettersResponseSchema.parse([letter])).toEqual([letter]);
  });

  it("비회원 발신(senderId, displayName null)과 키워드 0개를 허용한다", () => {
    const guest = {
      ...letter,
      senderId: null,
      displayName: null,
      keywords: [],
    };

    expect(newLettersResponseSchema.parse([guest])).toEqual([guest]);
  });

  it("message null을 허용한다", () => {
    const noMessage = { ...letter, message: null };

    expect(newLettersResponseSchema.parse([noMessage])).toEqual([noMessage]);
  });

  it("keywords가 없으면 실패한다", () => {
    const rest: Record<string, unknown> = { ...letter };
    delete rest.keywords;

    expect(newLettersResponseSchema.safeParse([rest]).success).toBe(false);
  });
});

describe("readNewLettersRequestSchema (C-3)", () => {
  it("id 목록을 파싱한다", () => {
    expect(readNewLettersRequestSchema.parse({ ids: [1, 2] })).toEqual({
      ids: [1, 2],
    });
  });

  it("ids가 없으면 실패한다", () => {
    expect(readNewLettersRequestSchema.safeParse({}).success).toBe(false);
  });
});

describe("homeGuestResponseSchema (C-4)", () => {
  const body = {
    receiverNickname: "지운",
    month: 12,
    stampCount: 1,
    shelves: [{ ...shelf, displayName: null }],
  };

  it("계약 필드를 파싱한다", () => {
    expect(homeGuestResponseSchema.parse(body)).toEqual(body);
  });

  it("receiverNickname이 없으면 실패한다", () => {
    const rest: Record<string, unknown> = { ...body };
    delete rest.receiverNickname;

    expect(homeGuestResponseSchema.safeParse(rest).success).toBe(false);
  });
});
