import { http, HttpResponse } from "msw";

import { BADGE_CATALOG } from "@/components/features/board/constants/badges";
import { BOARD_ENDPOINTS } from "@/components/features/board/constants/url";
import { type BadgesResponse } from "@/components/features/board/schemas/board";

import { apiUrl } from "../apiUrl";

export type BadgesMockScenario = "partial" | "none" | "all";

const SCENARIOS: readonly BadgesMockScenario[] = ["partial", "none", "all"];
const DEFAULT_SCENARIO: BadgesMockScenario = "partial";
const PARTIAL_ACQUIRED_COUNT = 3;

const isScenario = (value: string | undefined): value is BadgesMockScenario =>
  SCENARIOS.some((scenario) => scenario === value);

const initialScenario = (): BadgesMockScenario => {
  const fromEnv = process.env.NEXT_PUBLIC_BADGES_MOCK_SCENARIO;
  return isScenario(fromEnv) ? fromEnv : DEFAULT_SCENARIO;
};

let scenario = initialScenario();

export const setBadgesMockScenario = (next: BadgesMockScenario) => {
  scenario = next;
};

export const resetBadgesMockState = () => {
  scenario = initialScenario();
};

const isAcquired = (index: number, current: BadgesMockScenario) => {
  if (current === "all") return true;
  if (current === "none") return false;
  return index < PARTIAL_ACQUIRED_COUNT;
};

const buildBadges = (current: BadgesMockScenario): BadgesResponse =>
  BADGE_CATALOG.map(({ type }, index) => ({
    badgeType: type,
    acquired: isAcquired(index, current),
  }));

export const badgesHandlers = [
  http.get(apiUrl(BOARD_ENDPOINTS.badges), () =>
    HttpResponse.json(buildBadges(scenario)),
  ),
];
