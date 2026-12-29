import { http, HttpResponse } from "msw";
import { NextRequest } from "next/server";
import { expect, test } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { SHARE_LINK_MOCK_TOKENS } from "@/mocks/handlers/shareLink";
import { server } from "@/mocks/server";

import { proxy } from "./proxy";

const run = (token: string) =>
  proxy(new NextRequest(`http://localhost/s/${token}`));

const runGuestSend = (token: string) =>
  proxy(new NextRequest(`http://localhost/send-stamp/guest/${token}`));

// 페이지는 스트리밍이라 notFound()로는 404 상태를 못 준다. 비회원 보내기 화면도 여기서 막아야 한다.
test("비회원 보내기 화면의 유효한 토큰은 그대로 통과시킨다", async () => {
  const response = await runGuestSend(SHARE_LINK_MOCK_TOKENS.valid);

  expect(response.status).toBe(200);
  expect(response.headers.get("x-middleware-next")).toBe("1");
});

test("비회원 보내기 화면의 존재하지 않는 토큰은 404로 응답한다", async () => {
  expect((await runGuestSend("unknown")).status).toBe(404);
});

test("비회원 보내기 화면의 탈퇴한 회원 토큰은 404로 응답한다", async () => {
  expect((await runGuestSend(SHARE_LINK_MOCK_TOKENS.withdrawn)).status).toBe(
    404,
  );
});

test("다른 경로는 토큰을 확인하지 않고 통과시킨다", async () => {
  const response = await proxy(
    new NextRequest("http://localhost/send-stamp/message"),
  );

  expect(response.headers.get("x-middleware-next")).toBe("1");
});

test("유효한 토큰은 그대로 통과시킨다", async () => {
  const response = await run(SHARE_LINK_MOCK_TOKENS.valid);

  expect(response.status).toBe(200);
  expect(response.headers.get("x-middleware-next")).toBe("1");
});

test("존재하지 않는 토큰은 404로 응답한다", async () => {
  expect((await run("unknown")).status).toBe(404);
});

test("탈퇴한 회원의 토큰은 404로 응답한다", async () => {
  expect((await run(SHARE_LINK_MOCK_TOKENS.withdrawn)).status).toBe(404);
});

test("잘못된 퍼센트 인코딩 토큰은 404로 응답한다", async () => {
  expect((await run("%E0%A4%A")).status).toBe(404);
});

test("해석 중 서버 오류(5xx)가 나면 404로 응답한다", async () => {
  server.use(
    http.get(apiUrl("/api/share-links/:token"), () =>
      HttpResponse.json({ name: "INTERNAL", message: "오류" }, { status: 500 }),
    ),
  );

  expect((await run("any-token")).status).toBe(404);
});

test("해석 중 네트워크 오류가 나면 404로 응답한다", async () => {
  server.use(
    http.get(apiUrl("/api/share-links/:token"), () => HttpResponse.error()),
  );

  expect((await run("any-token")).status).toBe(404);
});
