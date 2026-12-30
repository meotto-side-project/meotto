import { describe, expect, test } from "vitest";

import { BOARD_ENDPOINTS } from "@/components/features/board/constants/url";

import { apiUrl } from "../apiUrl";

const checkIn = () =>
  fetch(apiUrl(BOARD_ENDPOINTS.checkIn), { method: "POST" });

describe("POST /api/attendance/check-in (C-6)", () => {
  test("204와 빈 본문을 준다", async () => {
    const response = await checkIn();

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });

  test("같은 날 두 번 호출해도 204다", async () => {
    const first = await checkIn();
    const second = await checkIn();

    expect([first.status, second.status]).toEqual([204, 204]);
  });
});
