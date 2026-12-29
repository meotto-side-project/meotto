import { http, HttpResponse } from "msw";
import { expect, test, vi } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { SHARE_LINK_MOCK_TOKENS } from "@/mocks/handlers/shareLink";
import { server } from "@/mocks/server";

import GuestSendStampPage, { metadata } from "./page";

const { notFound } = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error("NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({ notFound }));

const render = (token: string) =>
  GuestSendStampPage({ params: Promise.resolve({ token }) });

test("유효한 토큰이면 받는 사람 이름과 토큰으로 비회원 작성 화면을 돌려준다", async () => {
  const element = await render(SHARE_LINK_MOCK_TOKENS.valid);

  expect(element.props).toEqual({
    token: SHARE_LINK_MOCK_TOKENS.valid,
    receiverNickname: "멋토",
  });
});

test("존재하지 않는 토큰이면 404 처리한다", async () => {
  await expect(render("unknown")).rejects.toThrow("NOT_FOUND");
});

test("탈퇴한 회원의 토큰이면 404 처리한다", async () => {
  await expect(render(SHARE_LINK_MOCK_TOKENS.withdrawn)).rejects.toThrow(
    "NOT_FOUND",
  );
});

test("해석 중 서버 오류가 나면 404 처리한다", async () => {
  server.use(
    http.get(apiUrl("/api/share-links/:token"), () =>
      HttpResponse.json({ name: "INTERNAL", message: "오류" }, { status: 500 }),
    ),
  );

  await expect(render("any-token")).rejects.toThrow("NOT_FOUND");
});

test("검색엔진이 색인하지 않도록 noindex로 둔다", () => {
  expect(metadata.robots).toEqual({ index: false, follow: false });
});
