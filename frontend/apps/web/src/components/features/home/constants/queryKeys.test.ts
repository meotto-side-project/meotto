import { describe, expect, it } from "vitest";

import { homeQueryKeys } from "./queryKeys";

describe("homeQueryKeys", () => {
  it("모든 키가 home으로 시작한다", () => {
    for (const key of [
      homeQueryKeys.status(),
      homeQueryKeys.newLetters(),
      homeQueryKeys.guest("t"),
    ]) {
      expect(key[0]).toBe("home");
    }
  });

  it("키가 서로 구분된다", () => {
    const keys = [
      homeQueryKeys.status(),
      homeQueryKeys.newLetters(),
      homeQueryKeys.guest("t"),
    ].map((k) => JSON.stringify(k));

    expect(new Set(keys).size).toBe(keys.length);
  });

  it("guest 키는 토큰별로 다르다", () => {
    expect(homeQueryKeys.guest("a")).not.toEqual(homeQueryKeys.guest("b"));
  });
});
