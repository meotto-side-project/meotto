import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";

import { HOME_ENDPOINTS } from "@/components/features/home/constants/url";
import { apiUrl } from "@/mocks/apiUrl";
import { SHARE_LINK_MOCK_TOKENS } from "@/mocks/handlers/shareLink";
import { server } from "@/mocks/server";

import { resolveHomeGuest } from "./resolveHomeGuest";

test("유효한 토큰이면 받는 사람의 박스를 돌려준다", async () => {
  const home = await resolveHomeGuest(SHARE_LINK_MOCK_TOKENS.valid);

  expect(home).toMatchObject({
    receiverNickname: "Jimini",
    month: 10,
    stampCount: 8,
  });
  expect(home?.shelves).toHaveLength(8);
});

test("존재하지 않는 토큰(404)이면 null이다", async () => {
  expect(await resolveHomeGuest("unknown")).toBeNull();
});

test("탈퇴한 회원의 토큰(410)이면 null이다", async () => {
  expect(await resolveHomeGuest(SHARE_LINK_MOCK_TOKENS.withdrawn)).toBeNull();
});

test("서버 오류(500)는 그대로 던진다", async () => {
  server.use(
    http.get(apiUrl(HOME_ENDPOINTS.guestPath), () =>
      HttpResponse.json({ name: "INTERNAL", message: "오류" }, { status: 500 }),
    ),
  );

  await expect(resolveHomeGuest("any")).rejects.toThrow();
});

test("계약과 다른 응답이면 던진다", async () => {
  server.use(
    http.get(apiUrl(HOME_ENDPOINTS.guestPath), () =>
      HttpResponse.json({ receiverNickname: "x" }),
    ),
  );

  await expect(resolveHomeGuest("any")).rejects.toThrow();
});
