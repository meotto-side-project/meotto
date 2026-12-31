import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, it, vi } from "vitest";

import ProtectedLayout from "@/app/(protected)/layout";
import Providers from "@/app/providers";
import { BOARD_ENDPOINTS } from "@/components/features/board/constants/url";
import { MEMBER_ENDPOINTS } from "@/lib/member/url";
import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/",
}));

const CHILD_TEXT = "보호된 내용";

const meResponse = (profileCompleted: boolean) =>
  HttpResponse.json({
    id: 1,
    nickname: "토마토",
    handle: profileCompleted ? "tomato" : null,
    profileImageUrl: null,
    notificationEnabled: true,
    boardPublic: true,
    sentPraiseVisibility: "ALL",
    profileCompleted,
  });

const setup = (me: () => Response) => {
  let calls = 0;
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), me),
    http.post(apiUrl(BOARD_ENDPOINTS.checkIn), () => {
      calls += 1;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  render(
    <Providers>
      <ProtectedLayout>
        <p>{CHILD_TEXT}</p>
      </ProtectedLayout>
    </Providers>,
  );
  return { calls: () => calls };
};

it("로그인한 회원이 보호 화면에 들어오면 출석 체크인을 한 번 호출한다 (F-31)", async () => {
  const { calls } = setup(() => meResponse(true));

  expect(await screen.findByText(CHILD_TEXT)).toBeInTheDocument();
  await waitFor(() => expect(calls()).toBe(1));
});

it("가입이 끝나지 않은 회원에게는 체크인을 호출하지 않는다", async () => {
  const { calls } = setup(() => meResponse(false));

  await new Promise((resolve) => setTimeout(resolve, 100));

  expect(screen.queryByText(CHILD_TEXT)).not.toBeInTheDocument();
  expect(calls()).toBe(0);
});

it("회원 정보 조회가 실패하면 체크인을 호출하지 않는다", async () => {
  const { calls } = setup(() =>
    HttpResponse.json(
      { name: "INTERNAL_SERVER_ERROR", message: "error" },
      { status: 500 },
    ),
  );

  await new Promise((resolve) => setTimeout(resolve, 100));

  expect(screen.queryByText(CHILD_TEXT)).not.toBeInTheDocument();
  expect(calls()).toBe(0);
});
