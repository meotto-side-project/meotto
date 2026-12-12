import { beforeEach, describe, expect, test } from "vitest";

import { ACCOUNT_ERROR_NAMES } from "@/components/features/account/constants/errorNames";
import { ACCOUNT_ENDPOINTS } from "@/components/features/account/constants/url";
import { memberResponseSchema } from "@/lib/member/schemas";
import { MEMBER_ENDPOINTS } from "@/lib/member/url";

import { apiUrl } from "../apiUrl";
import { resetAccountMockState } from "./account";

const patchJson = (path: string, body: unknown) =>
  fetch(apiUrl(path), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const patchSettings = (body: unknown) =>
  patchJson(ACCOUNT_ENDPOINTS.settings, body);

const patchVisibility = (body: unknown) =>
  patchJson(ACCOUNT_ENDPOINTS.sentPraiseVisibility, body);

const patchProfile = (body: unknown) =>
  patchJson(ACCOUNT_ENDPOINTS.profile, body);

const getMe = async () => {
  const response = await fetch(apiUrl(MEMBER_ENDPOINTS.me));
  return { status: response.status, body: await response.json() };
};

beforeEach(() => {
  resetAccountMockState();
});

test("GET /me는 C-1 응답 형태(memberResponseSchema)로 200을 돌려준다", async () => {
  const { status, body } = await getMe();

  expect(status).toBe(200);
  expect(memberResponseSchema.strict().parse(body)).toEqual(body);
  expect(body).toMatchObject({
    notificationEnabled: true,
    boardPublic: true,
  });
});

test("PATCH /me/settings는 본문 없이 204를 돌려준다", async () => {
  const response = await patchSettings({ notificationEnabled: false });

  expect(response.status).toBe(204);
  expect(await response.text()).toBe("");
});

test("PATCH로 보낸 필드만 이후 GET /me에 반영된다", async () => {
  await patchSettings({ boardPublic: false });

  const { body } = await getMe();

  expect(body).toMatchObject({
    notificationEnabled: true,
    boardPublic: false,
  });
});

test("상태 초기화 후에는 기본값으로 돌아간다", async () => {
  await patchSettings({ notificationEnabled: false, boardPublic: false });
  await patchVisibility({ visibility: "PRIVATE" });
  await patchProfile({ nickname: "새 이름" });

  resetAccountMockState();
  const { body } = await getMe();

  expect(body).toMatchObject({
    nickname: "토마토",
    notificationEnabled: true,
    boardPublic: true,
    sentPraiseVisibility: "ALL",
  });
});

describe("PATCH /me/settings/sent-praise-visibility (C-5)", () => {
  test.each(["ALL", "NAME_ONLY", "PRIVATE"] as const)(
    "%s면 본문 없이 204를 돌려주고 이후 GET /me에 반영된다",
    async (visibility) => {
      if (visibility === "ALL") {
        await patchVisibility({ visibility: "PRIVATE" });
      }

      const response = await patchVisibility({ visibility });

      expect(response.status).toBe(204);
      expect(await response.text()).toBe("");
      const { body } = await getMe();
      expect(body.sentPraiseVisibility).toBe(visibility);
    },
  );

  test.each([
    ["허용 외 값", { visibility: "FRIENDS" }],
    ["visibility 누락", {}],
    ["소문자 값", { visibility: "all" }],
  ])(
    "%s이면 INVALID_VISIBILITY 400을 돌려주고 상태를 바꾸지 않는다",
    async (_case, body) => {
      const response = await patchVisibility(body);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        name: ACCOUNT_ERROR_NAMES.invalidVisibility,
        message: expect.any(String),
      });
      const me = await getMe();
      expect(me.body.sentPraiseVisibility).toBe("ALL");
    },
  );

  test("본문이 JSON이 아니어도 INVALID_VISIBILITY 400을 돌려준다", async () => {
    const response = await fetch(
      apiUrl(ACCOUNT_ENDPOINTS.sentPraiseVisibility),
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: "not-json",
      },
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      name: ACCOUNT_ERROR_NAMES.invalidVisibility,
    });
  });
});

describe("PATCH /me/profile (C-2)", () => {
  test("이름과 사진을 보내면 204 본문 없음을 돌려주고 내 정보에 반영한다", async () => {
    const response = await patchProfile({
      nickname: "새 이름",
      profileImageUrl: "https://images.meotto.test/profile/new.jpg",
    });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect((await getMe()).body).toMatchObject({
      nickname: "새 이름",
      profileImageUrl: "https://images.meotto.test/profile/new.jpg",
    });
  });

  test("이름만 보내면 이름만 바꾸고 사진은 그대로 둔다", async () => {
    await patchProfile({
      profileImageUrl: "https://images.meotto.test/profile/old.jpg",
    });

    const response = await patchProfile({ nickname: "이름만" });

    expect(response.status).toBe(204);
    expect((await getMe()).body).toMatchObject({
      nickname: "이름만",
      profileImageUrl: "https://images.meotto.test/profile/old.jpg",
    });
  });

  test("사진만 보내면 사진만 바꾸고 이름은 그대로 둔다", async () => {
    const response = await patchProfile({
      profileImageUrl: "https://images.meotto.test/profile/only.jpg",
    });

    expect(response.status).toBe(204);
    expect((await getMe()).body).toMatchObject({
      nickname: "토마토",
      profileImageUrl: "https://images.meotto.test/profile/only.jpg",
    });
  });

  test.each(["a", "가".repeat(11), "토마토🍅", "토마토!", ""])(
    "이름이 규칙을 벗어나면(%j) INVALID_NICKNAME 400을 돌려주고 바꾸지 않는다",
    async (nickname) => {
      const response = await patchProfile({ nickname });

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        name: ACCOUNT_ERROR_NAMES.invalidNickname,
      });
      expect((await getMe()).body).toMatchObject({ nickname: "토마토" });
    },
  );

  test("이름이 문자열이 아니면 INVALID_NICKNAME 400을 돌려준다", async () => {
    const response = await patchProfile({ nickname: 123 });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      name: ACCOUNT_ERROR_NAMES.invalidNickname,
    });
  });
});
