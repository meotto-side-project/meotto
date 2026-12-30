import { describe, expect, it } from "vitest";

import { boardQueryKeys } from "./queryKeys";

describe("boardQueryKeys", () => {
  const keys = () => [
    boardQueryKeys.stamps(0),
    boardQueryKeys.stampDetail(1),
    boardQueryKeys.topKeywords(5),
    boardQueryKeys.friends(),
    boardQueryKeys.badges(),
  ];

  it("모든 키가 board로 시작한다", () => {
    for (const key of keys()) {
      expect(key[0]).toBe("board");
    }
  });

  it("키가 서로 구분된다", () => {
    const serialized = keys().map((k) => JSON.stringify(k));

    expect(new Set(serialized).size).toBe(serialized.length);
  });

  it("인자가 다르면 키가 다르다", () => {
    expect(boardQueryKeys.stamps(0)).not.toEqual(boardQueryKeys.stamps(1));
    expect(boardQueryKeys.stampDetail(1)).not.toEqual(
      boardQueryKeys.stampDetail(2),
    );
    expect(boardQueryKeys.topKeywords(5)).not.toEqual(
      boardQueryKeys.topKeywords(3),
    );
  });
});
