import { http, HttpResponse } from "msw";

import { BOARD_ENDPOINTS } from "@/components/features/board/constants/url";
import { type TopKeywordsResponse } from "@/components/features/board/schemas/board";

import { apiUrl } from "../apiUrl";

export type BoardMockScenario = "many" | "empty";

const SCENARIOS: readonly BoardMockScenario[] = ["many", "empty"];
const DEFAULT_SCENARIO: BoardMockScenario = "many";

const isScenario = (value: string | undefined): value is BoardMockScenario =>
  SCENARIOS.some((scenario) => scenario === value);

const initialScenario = (): BoardMockScenario => {
  const fromEnv = process.env.NEXT_PUBLIC_BOARD_MOCK_SCENARIO;
  return isScenario(fromEnv) ? fromEnv : DEFAULT_SCENARIO;
};

const TOP_KEYWORDS: TopKeywordsResponse = [
  { keyword: "재미있어요", count: 12 },
  { keyword: "센스있어요", count: 9 },
  { keyword: "다정해요", count: 9 },
  { keyword: "응원해요", count: 6 },
  { keyword: "든든해요", count: 4 },
  { keyword: "배울 점이 많아요", count: 2 },
  { keyword: "믿음직해요", count: 1 },
];

const DEFAULT_LIMIT = 5;

let scenario = initialScenario();

export const setBoardMockScenario = (next: BoardMockScenario) => {
  scenario = next;
};

export const resetBoardMockState = () => {
  scenario = initialScenario();
};

const parseLimit = (value: string | null) => {
  const limit = Number(value);
  return Number.isInteger(limit) && limit > 0 ? limit : DEFAULT_LIMIT;
};

export const boardHandlers = [
  http.get(apiUrl(BOARD_ENDPOINTS.topKeywordsPath), ({ request }) => {
    if (scenario === "empty") {
      return HttpResponse.json([]);
    }
    const limit = parseLimit(new URL(request.url).searchParams.get("limit"));
    return HttpResponse.json(TOP_KEYWORDS.slice(0, limit));
  }),
];
