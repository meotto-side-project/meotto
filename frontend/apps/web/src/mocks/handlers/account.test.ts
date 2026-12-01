import { beforeEach, expect, test } from "vitest";

import { ACCOUNT_ENDPOINTS } from "@/components/features/account/constants/url";
import { memberResponseSchema } from "@/components/features/account/schemas/account";

import { apiUrl } from "../apiUrl";
import { resetAccountMockState } from "./account";

const patchSettings = (body: unknown) =>
  fetch(apiUrl(ACCOUNT_ENDPOINTS.settings), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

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

  resetAccountMockState();
  const { body } = await getMe();

  expect(body).toMatchObject({
    notificationEnabled: true,
    boardPublic: true,
  });
});
