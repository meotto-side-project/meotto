import { expect, test } from "vitest";

import { ACCOUNT_ERROR_NAMES } from "@/components/features/account/constants/errorNames";
import { ACCOUNT_ENDPOINTS } from "@/components/features/account/constants/url";

import { apiUrl } from "../apiUrl";

const patchProfile = (body: unknown) =>
  fetch(apiUrl(ACCOUNT_ENDPOINTS.profile), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const getMe = async () =>
  (await fetch(apiUrl(ACCOUNT_ENDPOINTS.me))).json() as Promise<
    Record<string, unknown>
  >;

test("이름과 사진을 보내면 204 본문 없음을 돌려주고 내 정보에 반영한다", async () => {
  const response = await patchProfile({
    nickname: "새 이름",
    profileImageUrl: "https://images.meotto.test/profile/new.jpg",
  });

  expect(response.status).toBe(204);
  expect(await response.text()).toBe("");
  expect(await getMe()).toMatchObject({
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
  expect(await getMe()).toMatchObject({
    nickname: "이름만",
    profileImageUrl: "https://images.meotto.test/profile/old.jpg",
  });
});

test("사진만 보내면 사진만 바꾸고 이름은 그대로 둔다", async () => {
  const response = await patchProfile({
    profileImageUrl: "https://images.meotto.test/profile/only.jpg",
  });

  expect(response.status).toBe(204);
  expect(await getMe()).toMatchObject({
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
    expect(await getMe()).toMatchObject({ nickname: "토마토" });
  },
);

test("이름이 문자열이 아니면 INVALID_NICKNAME 400을 돌려준다", async () => {
  const response = await patchProfile({ nickname: 123 });

  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({
    name: ACCOUNT_ERROR_NAMES.invalidNickname,
  });
});

test("앞선 테스트의 변경은 다음 테스트에 남지 않는다", async () => {
  expect(await getMe()).toMatchObject({
    nickname: "토마토",
    handle: null,
    profileImageUrl: null,
    profileCompleted: false,
  });
});
