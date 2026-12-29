import { describe, expect, it } from "vitest";

import { HOME_ENDPOINTS } from "./url";

describe("HOME_ENDPOINTS", () => {
  it("고정 경로를 반환한다", () => {
    expect(HOME_ENDPOINTS.status).toBe("/api/home");
    expect(HOME_ENDPOINTS.newLetters).toBe("/api/home/new-letters");
    expect(HOME_ENDPOINTS.readNewLetters).toBe("/api/home/new-letters/read");
    expect(HOME_ENDPOINTS.guestPath).toBe("/api/home/guest");
  });

  it("guest 토큰의 예약 문자를 인코딩한다", () => {
    const token = "a&b?c#d/e f";
    const url = HOME_ENDPOINTS.guest(token);

    expect(url).toBe(`/api/home/guest?token=${encodeURIComponent(token)}`);
    expect(url.split("token=")[1]).not.toMatch(/[&?#/ ]/);
  });
});
