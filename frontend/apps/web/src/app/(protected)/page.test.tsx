import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";

import HomePage from "@/app/(protected)/page";
import { resetFriendsMockState } from "@/mocks/handlers/friends";
import { resetHomeMockState } from "@/mocks/handlers/home";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  resetHomeMockState();
  resetFriendsMockState();
});

test("홈 페이지가 회원 홈 화면(main, 탭바, 홈 상태)을 렌더링한다", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <HomePage />
    </QueryClientProvider>,
  );

  expect(screen.getByRole("main")).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { level: 1, name: "홈" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("navigation", { name: "하단 메뉴" }),
  ).toBeInTheDocument();
  expect(await screen.findByText(/나의 \d+월 토마토/)).toBeInTheDocument();
});

test("+ 버튼을 누르면 친구 선택 바텀시트가 열린다 (F-14)", async () => {
  const user = userEvent.setup();
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <HomePage />
    </QueryClientProvider>,
  );
  await screen.findByText(/나의 \d+월 토마토/);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

  await user.click(
    screen.getByRole("button", { name: "친구에게 토마토 보내기" }),
  );

  expect(screen.getByRole("dialog", { name: "친구" })).toBeInTheDocument();
  expect(
    await screen.findByRole("button", { name: "이토마" }),
  ).toBeInTheDocument();
});
