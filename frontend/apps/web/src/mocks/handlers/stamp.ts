import { http, HttpResponse } from "msw";

import { STAMP_ERROR_NAMES } from "@/components/features/send-stamp/constants/errorNames";
import { STAMP_KEYWORDS } from "@/components/features/send-stamp/constants/keywords";
import { STAMP_ENDPOINTS } from "@/components/features/send-stamp/constants/url";
import {
  sendStampRequestSchema,
  type SendStampResponse,
} from "@/components/features/send-stamp/schemas/stamp";
import { SHARE_LINK_ERROR_NAMES } from "@/components/features/share-link/constants/errorNames";

import { apiUrl } from "../apiUrl";
import { isMockFriend } from "./friends";
import { SHARE_LINK_MOCK_TOKENS } from "./shareLink";

// BE GlobalExceptionHandler가 돌려주는 공통 검증 에러다(계약 표에는 없음).
const GLOBAL_ERROR_NAMES = {
  invalidRequestBody: "INVALID_REQUEST_BODY",
  validationError: "VALIDATION_ERROR",
} as const;

const FIRST_STAMP_ID = 1;

let nextStampId = FIRST_STAMP_ID;

// 테스트는 beforeEach에서 초기화한다.
export const resetStampMockState = () => {
  nextStampId = FIRST_STAMP_ID;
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
    if (!sendStampRequestSchema.safeParse(json).success) {
      return errorResponse(
        400,
        GLOBAL_ERROR_NAMES.validationError,
        "요청 형식이 올바르지 않습니다.",
      );
    }

    const body: SendStampResponse = {
      id: nextStampId++,
      // BE LocalDateTime처럼 오프셋(Z) 없이 준다. 화면이 Z를 가정해도 목에서만 통과하는 일을 막는다.
      createdAt: new Date().toISOString().slice(0, -1),
    };
    return HttpResponse.json(body, { status: 201 });
  }),
];
