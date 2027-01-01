import { describe, expect, test } from "vitest";

import { STAMP_KEYWORDS } from "../constants/keywords";
import { sendStampRequestSchema, sendStampResponseSchema } from "./stamp";

describe("sendStampRequestSchema", () => {
  test("회원 요청(receiverId)을 받는다", () => {
    const request = {
      receiverId: 3,
      keywords: ["다정해요"],
      message: "고마워요",
    };

    expect(sendStampRequestSchema.parse(request)).toEqual(request);
  });

  test("비회원 요청(shareLinkToken)을 받는다", () => {
    const request = { shareLinkToken: "abc", keywords: [] };

    expect(sendStampRequestSchema.parse(request)).toEqual(request);
  });

  test("receiverId와 shareLinkToken을 둘 다 보내면 거부한다", () => {
    const result = sendStampRequestSchema.safeParse({
      receiverId: 3,
      shareLinkToken: "abc",
      keywords: [],
      message: "안녕",
    });

    expect(result.success).toBe(false);
  });

  test("둘 다 없으면 거부한다", () => {
    expect(
      sendStampRequestSchema.safeParse({ keywords: [], message: "안녕" })
        .success,
    ).toBe(false);
  });

  test("키워드는 0개부터 10종 전부까지 받는다", () => {
    const withKeywords = (keywords: readonly string[]) =>
      sendStampRequestSchema.safeParse({ receiverId: 3, keywords });

    expect(withKeywords([]).success).toBe(true);
    expect(withKeywords(STAMP_KEYWORDS).success).toBe(true);
  });

  test("고정 10종 밖의 키워드와 11개 이상은 거부한다", () => {
    const withKeywords = (keywords: string[]) =>
      sendStampRequestSchema.safeParse({ receiverId: 3, keywords });

    expect(withKeywords(["없는 키워드"]).success).toBe(false);
    expect(withKeywords([...STAMP_KEYWORDS, STAMP_KEYWORDS[0]]).success).toBe(
      false,
    );
  });

  test("같은 키워드를 중복해서 보내면 거부한다", () => {
    const result = sendStampRequestSchema.safeParse({
      receiverId: 3,
      keywords: ["다정해요", "다정해요"],
    });

    expect(result.success).toBe(false);
  });

  test("receiverId는 양의 정수만, shareLinkToken은 빈 문자열을 거부한다", () => {
    expect(
      sendStampRequestSchema.safeParse({ receiverId: 0, keywords: [] }).success,
    ).toBe(false);
    expect(
      sendStampRequestSchema.safeParse({ shareLinkToken: "", keywords: [] })
        .success,
    ).toBe(false);
  });
});

describe("sendStampResponseSchema", () => {
  test.each([
    ["비회원 전송(viewKey 문자열)", "key-1"],
    ["회원 전송(viewKey null)", null],
  ])("%s 응답을 받는다", (_name, viewKey) => {
    const response = {
      id: 1,
      createdAt: "2026-12-16T10:00:00.123456",
      viewKey,
    };

    expect(sendStampResponseSchema.parse(response)).toEqual(response);
  });

  test("필드가 빠지면 거부한다", () => {
    expect(sendStampResponseSchema.safeParse({ id: 1 }).success).toBe(false);
    expect(
      sendStampResponseSchema.safeParse({
        id: 1,
        createdAt: "2026-12-16T10:00:00",
      }).success,
    ).toBe(false);
  });
});
