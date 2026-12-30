import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";

import MyBoardPage from "@/app/(protected)/my/page";
import { resetBoardMockState } from "@/mocks/handlers/board";

const push = vi.fn<(path: string) => void>();

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  push.mockClear();
  resetBoardMockState();
});

const renderPage = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MyBoardPage />
    </QueryClientProvider>,
  );
};

test("내 칭찬판 페이지가 칭찬판 메인 화면과 탭바를 렌더링한다", async () => {
  renderPage();

  expect(screen.getByRole("main")).toBeInTheDocument();
  expect(
    screen.getByRole("navigation", { name: "하단 메뉴" }),
  ).toBeInTheDocument();
  expect(await screen.findByText(/\d+개/)).toBeInTheDocument();
});

test("탭바에서 홈과 친구를 누르면 각 화면으로 이동한다", async () => {
  const user = userEvent.setup();
  renderPage();

  await user.click(screen.getByRole("button", { name: "Home" }));
  await user.click(screen.getByRole("button", { name: "Friend" }));

  expect(push).toHaveBeenNthCalledWith(1, "/");
  expect(push).toHaveBeenNthCalledWith(2, "/friends");
});
