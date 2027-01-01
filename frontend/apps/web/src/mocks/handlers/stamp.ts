import { getResponse, http, HttpResponse } from "msw";

import { STAMP_ERROR_NAMES } from "@/components/features/send-stamp/constants/errorNames";
import { STAMP_KEYWORDS } from "@/components/features/send-stamp/constants/keywords";
import { STAMP_ENDPOINTS } from "@/components/features/send-stamp/constants/url";
import type { SentStamp } from "@/components/features/send-stamp/schemas/sentStamp";
import {
  type SendStampRequest,
  sendStampRequestSchema,
  type SendStampResponse,
} from "@/components/features/send-stamp/schemas/stamp";
import { SHARE_LINK_ERROR_NAMES } from "@/components/features/share-link/constants/errorNames";
import { SHARE_LINK_ENDPOINTS } from "@/components/features/share-link/constants/url";
import { shareLinkResolveResponseSchema } from "@/components/features/share-link/schemas/shareLink";
import { FRIEND_ENDPOINTS } from "@/lib/friends/constants/url";
import { friendListResponseSchema } from "@/lib/friends/schemas/friends";

import { apiUrl } from "../apiUrl";
import { friendsHandlers, isMockFriend } from "./friends";
import { SHARE_LINK_MOCK_TOKENS, shareLinkHandlers } from "./shareLink";

// BE GlobalExceptionHandler가 돌려주는 공통 검증 에러다(계약 표에는 없음).
const GLOBAL_ERROR_NAMES = {
  invalidRequestBody: "INVALID_REQUEST_BODY",
  validationError: "VALIDATION_ERROR",
} as const;

const FIRST_STAMP_ID = 1;

interface MockSentStamp extends SentStamp {
  // 회원이 보낸 편지는 null이다.
  viewKey: string | null;
}

// 브라우저 목은 새로고침하면 보낸 편지가 사라지므로, 새 탭과 새로고침 화면을 볼 때 쓰는 고정 편지다.
// 비회원 편지는 그 탭의 sessionStorage에 viewKey를 넣어 두어야 열린다.
export const SENT_STAMP_MOCKS = {
  member: {
    id: 9001,
    receiverNickname: "이토마",
    keywords: ["다정해요", "재미있어요"],
    message: "늘 먼저 웃어 줘서 고마워",
    createdAt: "2026-12-20T10:00:00",
    viewKey: null,
  },
  guest: {
    id: 9002,
    receiverNickname: "멋토",
    keywords: ["따뜻해요"],
    message: null,
    createdAt: "2026-12-21T10:00:00",
    viewKey: "mock-view-key",
  },
} satisfies Record<string, MockSentStamp>;

const initialSentStamps = (): MockSentStamp[] =>
  Object.values(SENT_STAMP_MOCKS);

let nextStampId = FIRST_STAMP_ID;
let sentStamps = initialSentStamps();

// 테스트는 beforeEach에서 초기화한다.
export const resetStampMockState = () => {
  nextStampId = FIRST_STAMP_ID;
  sentStamps = initialSentStamps();
};

// 받는 사람 이름을 여기에 또 적어 두지 않도록 친구 목록과 공유 링크 목의 응답에서 읽는다.
const findReceiverNickname = async (
  request: SendStampRequest,
): Promise<string> => {
  if ("receiverId" in request) {
    const response = await getResponse(
      friendsHandlers,
      new Request(apiUrl(FRIEND_ENDPOINTS.list)),
    );
    const friends = friendListResponseSchema.parse(await response?.json());
    return friends.find(({ id }) => id === request.receiverId)?.nickname ?? "";
  }
  const response = await getResponse(
    shareLinkHandlers,
    new Request(apiUrl(SHARE_LINK_ENDPOINTS.resolve(request.shareLinkToken))),
  );
  return shareLinkResolveResponseSchema.parse(await response?.json())
    .receiverNickname;
};

const errorResponse = (status: number, name: string, message: string) =>
  HttpResponse.json({ name, message }, { status });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// null도 "값을 보냈다"로 본다. { shareLinkToken, receiverId: null }이 뒤 검사를 지나
// 계약 표에 없는 VALIDATION_ERROR로 끝나지 않고 INVALID_SENDER_CONTEXT가 되게 한다.
const hasValue = (value: unknown) => value !== undefined;

const knownKeywords: readonly string[] = STAMP_KEYWORDS;

export const stampHandlers = [
  http.post(apiUrl(STAMP_ENDPOINTS.send), async ({ request }) => {
    const json: unknown = await request.json().catch(() => undefined);
    if (!isRecord(json)) {
      return errorResponse(
        400,
        GLOBAL_ERROR_NAMES.invalidRequestBody,
        "요청 본문을 읽을 수 없습니다.",
      );
    }

    // receiverId와 shareLinkToken은 정확히 하나만 온다(C-1).
    if (hasValue(json.receiverId) === hasValue(json.shareLinkToken)) {
      return errorResponse(
        400,
        STAMP_ERROR_NAMES.invalidSenderContext,
        "receiverId와 shareLinkToken 중 정확히 하나만 보내야 합니다.",
      );
    }

    const keywords = Array.isArray(json.keywords) ? json.keywords : undefined;
    if (!keywords || keywords.length > STAMP_KEYWORDS.length) {
      return errorResponse(
        400,
        GLOBAL_ERROR_NAMES.validationError,
        "keywords: 0개 이상 10개 이하여야 합니다",
      );
    }
    if (
      keywords.some(
        (keyword) =>
          typeof keyword !== "string" || !knownKeywords.includes(keyword),
      )
    ) {
      return errorResponse(
        400,
        STAMP_ERROR_NAMES.invalidKeyword,
        "허용되지 않는 키워드입니다.",
      );
    }

    if (hasValue(json.receiverId)) {
      if (
        typeof json.receiverId !== "number" ||
        !isMockFriend(json.receiverId)
      ) {
        return errorResponse(
          404,
          STAMP_ERROR_NAMES.friendNotFound,
          "친구 관계가 아닙니다.",
        );
      }
    } else if (json.shareLinkToken === SHARE_LINK_MOCK_TOKENS.withdrawn) {
      return errorResponse(
        410,
        SHARE_LINK_ERROR_NAMES.invalid,
        "탈퇴한 회원의 링크입니다.",
      );
    } else if (json.shareLinkToken !== SHARE_LINK_MOCK_TOKENS.valid) {
      return errorResponse(
        404,
        SHARE_LINK_ERROR_NAMES.notFound,
        "존재하지 않는 링크입니다.",
      );
    }

    // 키워드가 없으면 공백만 있는 메시지는 메시지 없음으로 본다(trim 후 길이 0).
    const message = typeof json.message === "string" ? json.message : "";
    if (keywords.length === 0 && message.trim() === "") {
      return errorResponse(
        400,
        STAMP_ERROR_NAMES.emptyContent,
        "키워드를 선택하거나 메시지를 입력해야 합니다.",
      );
    }

    // 위 검사로 못 잡은 모양 오류(message가 문자열이 아님, 알 수 없는 키, 중복 키워드)를
    // FE 스키마로 한 번 더 걸러 VALIDATION_ERROR로 돌려준다.
    const parsed = sendStampRequestSchema.safeParse(json);
    if (!parsed.success) {
      return errorResponse(
        400,
        GLOBAL_ERROR_NAMES.validationError,
        "요청 형식이 올바르지 않습니다.",
      );
    }

    const id = nextStampId++;
    const body: SendStampResponse = {
      id,
      // BE LocalDateTime처럼 오프셋(Z) 없이 준다. 화면이 Z를 가정해도 목에서만 통과하는 일을 막는다.
      createdAt: new Date().toISOString().slice(0, -1),
      viewKey: "shareLinkToken" in parsed.data ? `mock-view-key-${id}` : null,
    };
    sentStamps.push({
      ...body,
      receiverNickname: await findReceiverNickname(parsed.data),
      keywords: parsed.data.keywords,
      message: message.trim() || null,
    });
    return HttpResponse.json(body, { status: 201 });
  }),
  // 없는 편지와 viewKey 불일치를 구분하지 않고 같은 404로 준다(C-2).
  http.get(apiUrl(`${STAMP_ENDPOINTS.send}/:id`), ({ params, request }) => {
    const requestedKey = new URL(request.url).searchParams.get("viewKey");
    const found = sentStamps.find(({ id }) => id === Number(params.id));
    if (!found || (found.viewKey !== null && found.viewKey !== requestedKey)) {
      return errorResponse(
        404,
        STAMP_ERROR_NAMES.stampNotFound,
        "존재하지 않거나 조회 권한이 없는 도장입니다.",
      );
    }

    const body: SentStamp = {
      id: found.id,
      receiverNickname: found.receiverNickname,
      keywords: found.keywords,
      message: found.message,
      createdAt: found.createdAt,
    };
    return HttpResponse.json(body);
  }),
];
