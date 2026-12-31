import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { BADGE_CATALOG } from "@/components/features/board/constants/badges";
import { BOARD_ENDPOINTS } from "@/components/features/board/constants/url";
import {
  badgeSchema,
  badgesResponseSchema,
} from "@/components/features/board/schemas/board";

import { apiUrl } from "../apiUrl";
import { resetBadgesMockState, setBadgesMockScenario } from "./badges";

beforeEach(() => setBadgesMockScenario("partial"));

afterEach(() => {
  vi.unstubAllEnvs();
});

const fetchBadges = async () => {
  const response = await fetch(apiUrl(BOARD_ENDPOINTS.badges));
  const body: unknown = await response.json();
  return { response, body, badges: badgesResponseSchema.parse(body) };
};

describe("GET /api/badges/me 목 (C-5)", () => {
  it("기본은 일부 획득이며 계약 스키마를 만족한다", async () => {
    const { response, badges } = await fetchBadges();

    expect(response.status).toBe(200);
    expect(badges).toHaveLength(BADGE_CATALOG.length);
    expect(badges.some((badge) => badge.acquired)).toBe(true);
    expect(badges.some((badge) => !badge.acquired)).toBe(true);
  });

  it("badgeType과 acquired 외의 필드를 만들지 않는다", async () => {
    const { body } = await fetchBadges();

    expect(body).toEqual(
      expect.arrayContaining([
        { badgeType: expect.any(String), acquired: expect.any(Boolean) },
      ]),
    );
    expect(z.array(badgeSchema.strict()).parse(body)).toEqual(body);
  });

  it("badgeType은 BE enum 6종을 한 번씩 준다", async () => {
    const { badges } = await fetchBadges();

    expect(badges.map((badge) => badge.badgeType).sort()).toEqual([
      "HAMBURGER",
      "JUICE",
      "KETCHUP",
      "PASTA",
      "PIZZA",
      "SALAD",
    ]);
  });

  it("none 시나리오는 모두 잠금이다", async () => {
    setBadgesMockScenario("none");

    const { badges } = await fetchBadges();

    expect(badges.every((badge) => !badge.acquired)).toBe(true);
  });

  it("all 시나리오는 모두 획득이다", async () => {
    setBadgesMockScenario("all");

    const { badges } = await fetchBadges();

    expect(badges.every((badge) => badge.acquired)).toBe(true);
  });

  it("reset하면 환경 변수가 없을 때 기본 시나리오로 돌아간다", async () => {
    vi.stubEnv("NEXT_PUBLIC_BADGES_MOCK_SCENARIO", "");
    setBadgesMockScenario("none");
    resetBadgesMockState();

    const { badges } = await fetchBadges();

    expect(badges.some((badge) => badge.acquired)).toBe(true);
  });
});
