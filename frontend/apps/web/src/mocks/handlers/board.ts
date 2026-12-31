import { http, HttpResponse } from "msw";

import { BOARD_PAGE_SIZE } from "@/components/features/board/constants/board";
import { BOARD_ENDPOINTS } from "@/components/features/board/constants/url";
import {
  type BoardFriendsResponse,
  type BoardStamp,
  type BoardStampDetail,
  type BoardStampsResponse,
  type TopKeywordsResponse,
} from "@/components/features/board/schemas/board";

import { apiUrl } from "../apiUrl";

export type BoardMockScenario = "many" | "full" | "empty";

const SCENARIOS: readonly BoardMockScenario[] = ["many", "full", "empty"];
const DEFAULT_SCENARIO: BoardMockScenario = "many";

const isScenario = (value: string | undefined): value is BoardMockScenario =>
  SCENARIOS.some((scenario) => scenario === value);

const initialScenario = (): BoardMockScenario => {
  const fromEnv = process.env.NEXT_PUBLIC_BOARD_MOCK_SCENARIO;
  return isScenario(fromEnv) ? fromEnv : DEFAULT_SCENARIO;
};

const MANY_TOTAL = 47;
const FIRST_UNREAD_ID = 38;
const NULL_NICKNAME_INTERVAL = 5;
const NICKNAMES = ["김지운", "이토마", "박멋토", "Tomato Kim"] as const;

const buildStamp = (id: number): BoardStamp => ({
  id,
  senderNickname:
    id % NULL_NICKNAME_INTERVAL === 0 ? null : NICKNAMES[id % NICKNAMES.length],
  read: id < FIRST_UNREAD_ID,
  createdAt: new Date(Date.UTC(2026, 8, 1, 0, id)).toISOString().slice(0, -1),
});

const buildStamps = (scenario: BoardMockScenario): BoardStamp[] => {
  if (scenario === "empty") {
    return [];
  }
  const total = scenario === "full" ? BOARD_PAGE_SIZE : MANY_TOTAL;
  return Array.from({ length: total }, (_, index) => buildStamp(index + 1));
};

const NO_KEYWORDS_INTERVAL = 4;
const NO_MESSAGE_INTERVAL = 3;
const DETAIL_KEYWORDS = ["재미있어요", "다정해요", "센스있어요"] as const;
const DETAIL_MESSAGE =
  "어쩌고 저쩌고 칭찬해. 늘 먼저 하는 너의 모습은 정말 멋있어.";

const buildStampDetail = (stamp: BoardStamp): BoardStampDetail => {
  const noKeywords = stamp.id % NO_KEYWORDS_INTERVAL === 0;
  const noMessage = !noKeywords && stamp.id % NO_MESSAGE_INTERVAL === 0;
  return {
    id: stamp.id,
    senderNickname: stamp.senderNickname,
    keywords: noKeywords
      ? []
      : DETAIL_KEYWORDS.slice(0, (stamp.id % DETAIL_KEYWORDS.length) + 1),
    message: noMessage ? null : DETAIL_MESSAGE,
    createdAt: stamp.createdAt,
  };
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

const FRIENDS: BoardFriendsResponse = [
  {
    friendId: 2,
    nickname: "김지운",
    profileImageUrl: "https://images.meotto.test/profile/2.jpg",
    exchangeCount: 16,
  },
  { friendId: 3, nickname: "이토마", profileImageUrl: null, exchangeCount: 9 },
  {
    friendId: 5,
    nickname: "Tomato Kim",
    profileImageUrl: "https://images.meotto.test/profile/5.jpg",
    exchangeCount: 4,
  },
  {
    friendId: 6,
    nickname: "멋쟁이 토마토 농장의 열두 번째 막내 친구",
    profileImageUrl: null,
    exchangeCount: 2,
  },
  { friendId: 4, nickname: "박멋토", profileImageUrl: null, exchangeCount: 1 },
];

const MANY_FRIEND_COUNT = 30;

const buildFriends = (current: BoardMockScenario): BoardFriendsResponse => {
  if (current === "empty") {
    return [];
  }
  if (current === "full") {
    return FRIENDS;
  }
  return Array.from({ length: MANY_FRIEND_COUNT }, (_, index) => ({
    friendId: index + 2,
    nickname: `${FRIENDS[index % FRIENDS.length].nickname} ${index + 1}`,
    profileImageUrl: null,
    exchangeCount: MANY_FRIEND_COUNT - index,
  }));
};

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

const parseNonNegativeInt = (value: string | null, fallback: number) => {
  const parsed = Number(value);
  return value !== null && Number.isInteger(parsed) && parsed >= 0
    ? parsed
    : fallback;
};

const checkInHandler = http.post(
  apiUrl(BOARD_ENDPOINTS.checkIn),
  () => new HttpResponse(null, { status: 204 }),
);

export const boardHandlers = [
  checkInHandler,
  http.get(apiUrl(BOARD_ENDPOINTS.topKeywordsPath), ({ request }) => {
    if (scenario === "empty") {
      return HttpResponse.json([]);
    }
    const limit = parseLimit(new URL(request.url).searchParams.get("limit"));
    return HttpResponse.json(TOP_KEYWORDS.slice(0, limit));
  }),
  http.get(apiUrl(`${BOARD_ENDPOINTS.stampsPath}/:stampId`), ({ params }) => {
    const stampId = Number(params.stampId);
    const stamp = buildStamps(scenario).find(({ id }) => id === stampId);
    if (!stamp) {
      return HttpResponse.json(
        { name: "STAMP_NOT_FOUND", message: "도장을 찾을 수 없습니다." },
        { status: 404 },
      );
    }
    return HttpResponse.json(buildStampDetail(stamp));
  }),
  http.get(apiUrl(BOARD_ENDPOINTS.friends), () =>
    HttpResponse.json(buildFriends(scenario)),
  ),
  http.get(apiUrl(BOARD_ENDPOINTS.stampsPath), ({ request }) => {
    const params = new URL(request.url).searchParams;
    const page = parseNonNegativeInt(params.get("page"), 0);
    const requestedSize = parseNonNegativeInt(
      params.get("size"),
      BOARD_PAGE_SIZE,
    );
    const size = requestedSize > 0 ? requestedSize : BOARD_PAGE_SIZE;
    const all = buildStamps(scenario);
    const body: BoardStampsResponse = {
      content: all.slice(page * size, (page + 1) * size),
      totalCount: all.length,
      page,
      size,
    };
    return HttpResponse.json(body);
  }),
];
