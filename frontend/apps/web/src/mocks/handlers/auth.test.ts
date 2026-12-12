import { expect, test } from "vitest";

import { AUTH_ERROR_NAMES } from "@/components/features/auth/constants/errorNames";
import { AUTH_ENDPOINTS } from "@/components/features/auth/constants/url";
import { MEMBER_ENDPOINTS } from "@/lib/member/url";

import { apiUrl } from "../apiUrl";

const postJson = (path: string, body: unknown) =>
  fetch(apiUrl(path), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

test("카카오 토큰이 있으면 로그인에 성공한다", async () => {
  const response = await postJson(AUTH_ENDPOINTS.kakaoLogin, {
    accessToken: "token",
  });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    needsProfileSetup: false,
    memberId: 1,
  });
});

test("카카오 토큰이 비어 있으면 INVALID_KAKAO_TOKEN 401을 돌려준다", async () => {
  const response = await postJson(AUTH_ENDPOINTS.kakaoLogin, {
    accessToken: "",
  });

  expect(response.status).toBe(401);
  expect(await response.json()).toMatchObject({
    name: AUTH_ERROR_NAMES.invalidKakaoToken,
  });
});

test("Apple 토큰이 있으면 로그인에 성공한다", async () => {
  const response = await postJson(AUTH_ENDPOINTS.appleLogin, {
    identityToken: "token",
  });

  expect(response.status).toBe(200);
});

test("Apple 토큰이 없으면 INVALID_APPLE_TOKEN 401을 돌려준다", async () => {
  const response = await postJson(AUTH_ENDPOINTS.appleLogin, {});

  expect(response.status).toBe(401);
  expect(await response.json()).toMatchObject({
    name: AUTH_ERROR_NAMES.invalidAppleToken,
  });
});

test("네이버 토큰이 있으면 로그인에 성공한다", async () => {
  const response = await postJson(AUTH_ENDPOINTS.naverLogin, {
    accessToken: "token",
  });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    needsProfileSetup: false,
    memberId: 1,
  });
});

test("네이버 토큰이 비어 있으면 INVALID_NAVER_TOKEN 401을 돌려준다", async () => {
  const response = await postJson(AUTH_ENDPOINTS.naverLogin, {
    accessToken: "",
  });

  expect(response.status).toBe(401);
  expect(await response.json()).toMatchObject({
    name: AUTH_ERROR_NAMES.invalidNaverToken,
  });
});

const signupProfile = (body: unknown) =>
  postJson(AUTH_ENDPOINTS.signupProfile, body);

test("아이디 제안은 규칙에 맞는 handle을 돌려준다", async () => {
  const response = await fetch(apiUrl(AUTH_ENDPOINTS.handleSuggestion));

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ handle: "tomato_1234" });
});

test("내 정보는 가입 미완료 상태를 돌려준다", async () => {
  const response = await fetch(apiUrl(MEMBER_ENDPOINTS.me));

  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    handle: null,
    profileCompleted: false,
  });
});

test("가입 프로필이 올바르면 201 본문 없음을 돌려준다", async () => {
  const response = await signupProfile({ nickname: "토마토", handle: "abc" });

  expect(response.status).toBe(201);
  expect(await response.text()).toBe("");
});

test("이름이 규칙을 벗어나면 INVALID_NICKNAME 400을 돌려준다", async () => {
  const response = await signupProfile({ nickname: "a", handle: "abc" });

  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({
    name: AUTH_ERROR_NAMES.invalidNickname,
  });
});

test("아이디가 규칙을 벗어나면 INVALID_HANDLE 400을 돌려준다", async () => {
  const response = await signupProfile({ nickname: "토마토", handle: "a..b" });

  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({
    name: AUTH_ERROR_NAMES.invalidHandle,
  });
});

test("이미 쓰는 아이디면 HANDLE_DUPLICATED 409를 돌려준다", async () => {
  const response = await signupProfile({
    nickname: "토마토",
    handle: "meotto",
  });

  expect(response.status).toBe(409);
  expect(await response.json()).toMatchObject({
    name: AUTH_ERROR_NAMES.handleDuplicated,
  });
});

test("가입을 마치면 내 정보에 이름, 아이디, 사진과 가입 완료가 반영된다", async () => {
  await signupProfile({
    nickname: "새 이름",
    handle: "new_handle",
    profileImageUrl: "https://images.meotto.test/profile/mock.jpg",
  });

  const response = await fetch(apiUrl(MEMBER_ENDPOINTS.me));

  expect(await response.json()).toMatchObject({
    nickname: "새 이름",
    handle: "new_handle",
    profileImageUrl: "https://images.meotto.test/profile/mock.jpg",
    profileCompleted: true,
  });
});

test("사진 없이 가입하면 내 정보의 사진은 그대로 둔다", async () => {
  await signupProfile({ nickname: "새 이름", handle: "new_handle" });

  const response = await fetch(apiUrl(MEMBER_ENDPOINTS.me));

  expect(await response.json()).toMatchObject({
    handle: "new_handle",
    profileImageUrl: null,
    profileCompleted: true,
  });
});

test("이미 가입을 마친 회원이 다시 가입하면 ALREADY_SIGNED_UP 409를 돌려주고 첫 값을 유지한다", async () => {
  await signupProfile({ nickname: "첫 이름", handle: "first_user" });

  const response = await signupProfile({
    nickname: "둘째 이름",
    handle: "second_user",
  });

  expect(response.status).toBe(409);
  expect(await response.json()).toMatchObject({
    name: AUTH_ERROR_NAMES.alreadySignedUp,
  });
  const me = await fetch(apiUrl(MEMBER_ENDPOINTS.me));
  expect(await me.json()).toMatchObject({
    nickname: "첫 이름",
    handle: "first_user",
    profileCompleted: true,
  });
});

test("가입이 실패하면 내 정보는 미완료 상태로 남는다", async () => {
  await signupProfile({ nickname: "토마토", handle: "meotto" });

  const response = await fetch(apiUrl(MEMBER_ENDPOINTS.me));

  expect(await response.json()).toMatchObject({
    handle: null,
    profileCompleted: false,
  });
});
