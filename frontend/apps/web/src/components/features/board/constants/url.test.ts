import { describe, expect, it } from "vitest";

import { BOARD_ENDPOINTS } from "./url";

describe("BOARD_ENDPOINTS", () => {
  it("고정 경로를 반환한다", () => {
    expect(BOARD_ENDPOINTS.stampsPath).toBe("/api/boards/me/stamps");
    expect(BOARD_ENDPOINTS.friends).toBe("/api/boards/me/friends");
    expect(BOARD_ENDPOINTS.badges).toBe("/api/badges/me");
    expect(BOARD_ENDPOINTS.checkIn).toBe("/api/attendance/check-in");
  });

  it("쿼리 파라미터를 붙인다", () => {
    expect(BOARD_ENDPOINTS.stamps(2, 15)).toBe(
      "/api/boards/me/stamps?page=2&size=15",
    );
    expect(BOARD_ENDPOINTS.topKeywords(5)).toBe(
      "/api/boards/me/top-keywords?limit=5",
    );
  });

  it("도장 상세 경로에 id를 넣는다", () => {
    expect(BOARD_ENDPOINTS.stampDetail(7)).toBe("/api/boards/me/stamps/7");
  });
});
