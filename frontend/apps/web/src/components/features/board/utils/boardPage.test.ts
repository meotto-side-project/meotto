import { describe, expect, it } from "vitest";

import { getBoardPageCount } from "./boardPage";

describe("getBoardPageCount", () => {
  it("도장이 없어도 최소 1판이다", () => {
    expect(getBoardPageCount(0)).toBe(1);
  });

  it("20칸이 정확히 차면 빈 판을 더 만들지 않는다", () => {
    expect(getBoardPageCount(20)).toBe(1);
  });

  it("21개째 도장부터 다음 판이 생긴다", () => {
    expect(getBoardPageCount(21)).toBe(2);
    expect(getBoardPageCount(40)).toBe(2);
    expect(getBoardPageCount(41)).toBe(3);
  });
});
