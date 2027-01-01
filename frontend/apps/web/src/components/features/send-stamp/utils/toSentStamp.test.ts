import { describe, expect, it } from "vitest";

import { toSentStamp } from "./toSentStamp";

const response = {
  id: 7,
  createdAt: "2026-09-20T10:00:00",
  viewKey: "key-1",
};

const convert = (message: string | undefined) =>
  toSentStamp(
    response,
    { receiverId: 3, keywords: ["다정해요", "귀여워요"], message },
    "이토마",
  );

describe("toSentStamp", () => {
  it("조회 응답과 같은 필드만 담고 viewKey는 담지 않는다", () => {
    expect(convert("고마워")).toEqual({
      id: 7,
      receiverNickname: "이토마",
      keywords: ["다정해요", "귀여워요"],
      message: "고마워",
      createdAt: "2026-09-20T10:00:00",
    });
  });

  it("메시지는 서버처럼 앞뒤 공백을 지우고, 없거나 비면 null이다", () => {
    expect(convert(" 고마워\n").message).toBe("고마워");
    expect(convert("   ").message).toBeNull();
    expect(convert(undefined).message).toBeNull();
  });
});
