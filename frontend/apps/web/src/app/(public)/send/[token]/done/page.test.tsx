import { http, HttpResponse } from "msw";
import { expect, test, vi } from "vitest";

import { HOME_ENDPOINTS } from "@/components/features/home/constants/url";
import { apiUrl } from "@/mocks/apiUrl";
import { SHARE_LINK_MOCK_TOKENS } from "@/mocks/handlers/shareLink";
import { server } from "@/mocks/server";

import GuestHomePage, { metadata } from "./page";

const { notFound } = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error("NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({ notFound }));

const render = (token: string) =>
  GuestHomePage({ params: Promise.resolve({ token }) });

test("유효한 토큰이면 받는 사람의 박스 화면을 돌려준다", async () => {
  const element = await render(SHARE_LINK_MOCK_TOKENS.valid);

  expect(element.props.home).toMatchObject({
    receiverNickname: "Jimini",
    month: 10,
    stampCount: 8,
  });
});

test("존재하지 않는 토큰(404)이면 notFound 처리한다", async () => {
  await expect(render("unknown")).rejects.toThrow("NOT_FOUND");
});

test("탈퇴한 회원의 토큰(410)이면 notFound 처리한다", async () => {
  await expect(render(SHARE_LINK_MOCK_TOKENS.withdrawn)).rejects.toThrow(
    "NOT_FOUND",
  );
});

test("서버 오류(500)는 404로 숨기지 않고 에러로 던진다", async () => {
  server.use(
    http.get(apiUrl(HOME_ENDPOINTS.guestPath), () =>
      HttpResponse.json({ name: "INTERNAL", message: "오류" }, { status: 500 }),
    ),
  );

  await expect(render("any")).rejects.not.toThrow("NOT_FOUND");
  expect(notFound).not.toHaveBeenCalled();
});

test("메타는 noindex이고 받는 사람 정보를 넣지 않는다", () => {
  expect(metadata.robots).toEqual({ index: false, follow: false });
  expect(JSON.stringify(metadata)).not.toContain("Jimini");
});
