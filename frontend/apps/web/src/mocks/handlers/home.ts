import { http, HttpResponse } from "msw";

import { HOME_ENDPOINTS } from "@/components/features/home/constants/url";
import { type HomeStatusResponse } from "@/components/features/home/schemas/home";

import { apiUrl } from "../apiUrl";

export type HomeMockScenario = "newLetter" | "box" | "empty";

const SCENARIOS: readonly HomeMockScenario[] = ["newLetter", "box", "empty"];
const DEFAULT_SCENARIO: HomeMockScenario = "box";

const isScenario = (value: string | undefined): value is HomeMockScenario =>
  SCENARIOS.some((scenario) => scenario === value);

const initialScenario = (): HomeMockScenario => {
  const fromEnv = process.env.NEXT_PUBLIC_HOME_MOCK_SCENARIO;
  return isScenario(fromEnv) ? fromEnv : DEFAULT_SCENARIO;
};

let scenario = initialScenario();

export const setHomeMockScenario = (next: HomeMockScenario) => {
  scenario = next;
};

export const resetHomeMockState = () => {
  scenario = initialScenario();
};

const createdAt = () => new Date().toISOString().slice(0, -1);

const shelfItem = (id: number, displayName: string | null) => ({
  id,
  displayName,
  read: true,
  createdAt: createdAt(),
});

const buildStatus = (current: HomeMockScenario): HomeStatusResponse => {
  const month = new Date().getMonth() + 1;

  if (current === "empty") {
    return { newLetterCount: 0, month, stampCount: 0, shelves: [] };
  }

  const shelves = [
    shelfItem(1, "김지운"),
    shelfItem(2, "이토마"),
    shelfItem(3, null),
    shelfItem(4, "박멋토"),
    shelfItem(5, "Tomato Kim"),
    shelfItem(6, "김지운"),
    shelfItem(7, null),
  ];

  if (current === "newLetter") {
    return {
      newLetterCount: 3,
      month,
      stampCount: 2,
      shelves: shelves.slice(0, 2),
    };
  }

  return { newLetterCount: 0, month, stampCount: shelves.length, shelves };
};

export const homeHandlers = [
  http.get(apiUrl(HOME_ENDPOINTS.status), () =>
    HttpResponse.json(buildStatus(scenario)),
  ),
];
