import { describe, expect, it } from "vitest";

import { chunkShelves } from "./chunkShelves";

describe("chunkShelves", () => {
  it("한 줄에 최대 3개씩 나눈다", () => {
    expect(chunkShelves([1, 2, 3, 4, 5, 6, 7])).toEqual([
      [1, 2, 3],
      [4, 5, 6],
      [7],
    ]);
  });

  it("3개 이하면 한 줄이다", () => {
    expect(chunkShelves([1, 2, 3])).toEqual([[1, 2, 3]]);
    expect(chunkShelves([1])).toEqual([[1]]);
  });

  it("비어 있으면 줄이 없다", () => {
    expect(chunkShelves([])).toEqual([]);
  });
});
