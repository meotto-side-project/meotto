import { describe, expect, test } from "vitest";

import { sentStampSchema } from "./sentStamp";

const response = {
  id: 1,
  receiverNickname: "이토마",
  keywords: ["다정해요"],
  message: "고마워",
  createdAt: "2026-12-16T10:00:00.123456",
};

describe("sentStampSchema", () => {
  test("단건 조회 응답을 받고 메시지는 null일 수 있다", () => {
    expect(sentStampSchema.parse(response)).toEqual(response);
    expect(
      sentStampSchema.safeParse({ ...response, message: null }).success,
    ).toBe(true);
  });

  test("고정 10종에 없는 키워드도 받는다", () => {
    expect(
      sentStampSchema.safeParse({ ...response, keywords: ["예전 키워드"] })
        .success,
    ).toBe(true);
  });

  test("필드가 빠지면 거부한다", () => {
    expect(
      sentStampSchema.safeParse({ ...response, receiverNickname: undefined })
        .success,
    ).toBe(false);
  });
});
