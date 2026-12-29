import { http, HttpResponse } from "msw";

import { HOME_ENDPOINTS } from "@/components/features/home/constants/url";
import {
  type HomeGuestResponse,
  type HomeStatusResponse,
  type NewLetter,
  readNewLettersRequestSchema,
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

const INITIAL_LETTERS: readonly NewLetter[] = [
  {
    id: 1,
    senderId: 3,
    displayName: "이토마",
    keywords: ["재미있어요", "다정해요"],
    message:
      "어쩌고 저쩌고 칭찬해. 늘 먼저 하는 너의 모습은 정말 멋있어. 어쩌고 저쩌고 칭찬해. 늘 먼저 하는 너의 모습은 정말 멋있어.",
    createdAt: "2026-09-20T10:30:00",
  },
  {
    id: 2,
    senderId: null,
    displayName: null,
    keywords: ["응원해요"],
    message: "항상 곁에서 응원해줘서 고마워. 네 덕분에 힘이 나.",
    createdAt: "2026-09-21T09:00:00",
  },
  {
    id: 3,
    senderId: 2,
    displayName: "박토마",
    keywords: [],
    message: "오늘도 수고했어. 네가 있어서 우리 팀이 든든해.",
    createdAt: "2026-09-22T18:45:00",
  },
];

let scenario = initialScenario();
let unreadIds = new Set(INITIAL_LETTERS.map((letter) => letter.id));

export const setHomeMockScenario = (next: HomeMockScenario) => {
  scenario = next;
};

export const resetHomeMockState = () => {
  scenario = initialScenario();
  unreadIds = new Set(INITIAL_LETTERS.map((letter) => letter.id));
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

  http.get(apiUrl(HOME_ENDPOINTS.newLetters), () =>
    HttpResponse.json(INITIAL_LETTERS.filter(({ id }) => unreadIds.has(id))),
  ),

  http.post(apiUrl(HOME_ENDPOINTS.readNewLetters), async ({ request }) => {
    const json: unknown = await request.json().catch(() => undefined);
    const parsed = readNewLettersRequestSchema.safeParse(json);
    if (!parsed.success) {
      return HttpResponse.json(
        { name: "VALIDATION_ERROR", message: "요청 형식이 올바르지 않습니다." },
        { status: 400 },
      );
    }
    parsed.data.ids.forEach((id) => unreadIds.delete(id));
    return new HttpResponse(null, { status: 204 });
  }),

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
