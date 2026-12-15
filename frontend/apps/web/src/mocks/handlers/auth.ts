import { http, HttpResponse } from "msw";

import { AUTH_ERROR_NAMES } from "@/components/features/auth/constants/errorNames";
import { AUTH_ENDPOINTS } from "@/components/features/auth/constants/url";
import {
  handleSchema,
  nicknameSchema,
} from "@/components/features/auth/schemas/auth";

import { apiUrl } from "../apiUrl";
import { getMockMember, updateMockMember } from "../data/memberState";

const loginSuccess = () =>
  HttpResponse.json({ needsProfileSetup: false, memberId: 1 });

const invalidToken = (name: string) =>
  HttpResponse.json(
    { name, message: "유효하지 않은 소셜 토큰입니다." },
    { status: 401 },
  );

const hasToken = (body: unknown, key: string) =>
  typeof body === "object" &&
  body !== null &&
  key in body &&
  typeof body[key as keyof typeof body] === "string" &&
  body[key as keyof typeof body] !== "";

const DUPLICATED_HANDLE = "meotto";

const errorResponse = (name: string, message: string, status: number) =>
  HttpResponse.json({ name, message }, { status });

const REFRESH_TOKEN_COOKIE = "refresh_token";

// 목 환경에는 실제 HttpOnly 쿠키가 없어 쿠키가 없으면 204로 두고, 에러는 약속된 쿠키 값으로 재현한다.
const REISSUE_FAILURES = new Map<
  string,
  { name: string; message: string; status: number }
>([
  [
    "not-found",
    {
      name: AUTH_ERROR_NAMES.refreshTokenNotFound,
      message: "리프레시 토큰을 찾을 수 없습니다.",
      status: 401,
    },
  ],
  [
    "invalid",
    {
      name: AUTH_ERROR_NAMES.invalidRefreshToken,
      message: "유효하지 않은 리프레시 토큰입니다.",
      status: 401,
    },
  ],
  [
    "missing",
    {
      name: AUTH_ERROR_NAMES.missingCookie,
      message: "쿠키가 없습니다.",
      status: 400,
    },
  ],
  [
    "withdrawn",
    {
      name: AUTH_ERROR_NAMES.memberNotFound,
      message: "회원을 찾을 수 없습니다.",
      status: 404,
    },
  ],
]);

const stringField = (body: unknown, key: string) =>
  typeof body === "object" &&
  body !== null &&
  key in body &&
  typeof body[key as keyof typeof body] === "string"
    ? (body[key as keyof typeof body] as string)
    : undefined;

export const authHandlers = [
  http.post(apiUrl(AUTH_ENDPOINTS.kakaoLogin), async ({ request }) =>
    hasToken(await request.json(), "accessToken")
      ? loginSuccess()
      : invalidToken(AUTH_ERROR_NAMES.invalidKakaoToken),
  ),
  http.post(apiUrl(AUTH_ENDPOINTS.appleLogin), async ({ request }) =>
    hasToken(await request.json(), "identityToken")
      ? loginSuccess()
      : invalidToken(AUTH_ERROR_NAMES.invalidAppleToken),
  ),
  http.post(apiUrl(AUTH_ENDPOINTS.naverLogin), async ({ request }) =>
    hasToken(await request.json(), "accessToken")
      ? loginSuccess()
      : invalidToken(AUTH_ERROR_NAMES.invalidNaverToken),
  ),
  http.post(apiUrl(AUTH_ENDPOINTS.reissue), ({ cookies }) => {
    const failure = REISSUE_FAILURES.get(cookies[REFRESH_TOKEN_COOKIE] ?? "");
    return failure
      ? errorResponse(failure.name, failure.message, failure.status)
      : new HttpResponse(null, { status: 204 });
  }),
  http.get(apiUrl(AUTH_ENDPOINTS.handleSuggestion), () =>
    HttpResponse.json({ handle: "tomato_1234" }),
  ),
  http.post(apiUrl(AUTH_ENDPOINTS.signupProfile), async ({ request }) => {
    const body: unknown = await request.json();
    if (getMockMember().handle !== null) {
      return errorResponse(
        AUTH_ERROR_NAMES.alreadySignedUp,
        "이미 가입을 마친 회원입니다.",
        409,
      );
    }
    if (!nicknameSchema.safeParse(stringField(body, "nickname")).success) {
      return errorResponse(
        AUTH_ERROR_NAMES.invalidNickname,
        "이름 형식이 올바르지 않습니다.",
        400,
      );
    }
    const handle = stringField(body, "handle");
    if (!handleSchema.safeParse(handle).success) {
      return errorResponse(
        AUTH_ERROR_NAMES.invalidHandle,
        "아이디 형식이 올바르지 않습니다.",
        400,
      );
    }
    if (handle === DUPLICATED_HANDLE) {
      return errorResponse(
        AUTH_ERROR_NAMES.handleDuplicated,
        "이미 사용 중인 아이디입니다.",
        409,
      );
    }
    const profileImageUrl = stringField(body, "profileImageUrl");
    updateMockMember({
      nickname: stringField(body, "nickname"),
      handle,
      ...(profileImageUrl !== undefined ? { profileImageUrl } : {}),
      profileCompleted: true,
    });
    return new HttpResponse(null, { status: 201 });
  }),
];
