import { beforeEach, describe, expect, test } from "vitest";

import { ACCOUNT_ERROR_NAMES } from "@/components/features/account/constants/errorNames";
import { ACCOUNT_ENDPOINTS } from "@/components/features/account/constants/url";
import { memberResponseSchema } from "@/components/features/account/schemas/account";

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

const getMe = async () => {
  const response = await fetch(apiUrl(ACCOUNT_ENDPOINTS.me));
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

  resetAccountMockState();
  const { body } = await getMe();

  expect(body).toMatchObject({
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
