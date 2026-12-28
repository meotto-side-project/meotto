import { describe, expect, it } from "vitest";

import { HOME_ROUTES } from "./routes";

describe("HOME_ROUTES", () => {
  it("고정 경로를 반환한다", () => {
    expect(HOME_ROUTES.home).toBe("/");
    expect(HOME_ROUTES.myBoard).toBe("/my");
    expect(HOME_ROUTES.friends).toBe("/friends");
    expect(HOME_ROUTES.newLetters).toBe("/new-letters");
  });

  it("friendBoard는 memberId로 경로를 만든다", () => {
    expect(HOME_ROUTES.friendBoard(42)).toBe("/friends/42");
  });
});
