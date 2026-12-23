import { http, HttpResponse } from "msw";

import { HOME_ENDPOINTS } from "@/components/features/home/constants/url";
import {
  type NewLetter,
  readNewLettersRequestSchema,
} from "@/components/features/home/schemas/home";

import { apiUrl } from "../apiUrl";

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

let unreadIds = new Set(INITIAL_LETTERS.map((letter) => letter.id));

// 테스트는 beforeEach에서 초기화한다.
export const resetHomeMockState = () => {
  unreadIds = new Set(INITIAL_LETTERS.map((letter) => letter.id));
};

export const homeHandlers = [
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
];
