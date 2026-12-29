import { http, HttpResponse } from "msw";

import { HOME_ENDPOINTS } from "@/components/features/home/constants/url";
import {
  type HomeGuestResponse,
  type HomeStatusResponse,
} from "@/components/features/home/schemas/home";
import { SHARE_LINK_ERROR_NAMES } from "@/components/features/share-link/constants/errorNames";

import { apiUrl } from "../apiUrl";
import { SHARE_LINK_MOCK_TOKENS } from "./shareLink";

export type HomeMockScenario = "newLetter" | "box" | "many" | "empty";

const SCENARIOS: readonly HomeMockScenario[] = [
  "newLetter",
  "box",
  "many",
  "empty",
];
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

const MANY_SHELF_COUNT = 13;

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

  if (current === "many") {
    const many = Array.from({ length: MANY_SHELF_COUNT }, (_, index) =>
      shelfItem(index + 1, shelves[index % shelves.length].displayName),
    );
    return {
      newLetterCount: 0,
      month,
      stampCount: many.length,
      shelves: many,
    };
  }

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

const GUEST_SHELF_NAMES = [
  null,
  null,
  "Minjun",
  "Minjun",
  "Minjun",
  "Minjun",
  null,
  "Minjun",
] as const;

const buildGuestHome = (): HomeGuestResponse => ({
  receiverNickname: "Jimini",
  month: 10,
  stampCount: GUEST_SHELF_NAMES.length,
  shelves: GUEST_SHELF_NAMES.map((name, index) => shelfItem(index + 1, name)),
});

const guestError = (name: string, message: string, status: number) =>
  HttpResponse.json({ name, message }, { status });

export const homeHandlers = [
  http.get(apiUrl(HOME_ENDPOINTS.status), () =>
    HttpResponse.json(buildStatus(scenario)),
  ),
  http.get(apiUrl(HOME_ENDPOINTS.guestPath), ({ request }) => {
    const token = new URL(request.url).searchParams.get("token");
    if (token === SHARE_LINK_MOCK_TOKENS.valid) {
      return HttpResponse.json(buildGuestHome());
    }
    if (token === SHARE_LINK_MOCK_TOKENS.withdrawn) {
      return guestError(
        SHARE_LINK_ERROR_NAMES.invalid,
        "탈퇴한 회원의 링크입니다.",
        410,
      );
    }
    return guestError(
      SHARE_LINK_ERROR_NAMES.notFound,
      "존재하지 않는 링크입니다.",
      404,
    );
  }),
];
