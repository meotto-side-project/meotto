import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";

import MyBoardPage from "@/app/(protected)/my/page";
import { SessionEndContext } from "@/lib/auth/sessionEndContext";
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
      <SessionEndContext value={() => undefined}>
        <MyBoardPage />
      </SessionEndContext>
    </QueryClientProvider>,
  );
};

test("내 칭찬판 페이지가 칭찬판 메인 화면과 탭바를 렌더링한다", async () => {
  renderPage();

  expect(screen.getByRole("main")).toBeInTheDocument();
  expect(
    screen.getByRole("navigation", { name: "하단 메뉴" }),
  ).toBeInTheDocument();
  const total = screen.getByRole("region", { name: "내 상자 속 전체 토마토" });
  expect(await within(total).findByText(/\d+개/)).toBeInTheDocument();
});

test("내 칭찬판 페이지가 주고 받은 토마토 친구 목록을 전부 보여준다", async () => {
  renderPage();

  const list = await screen.findByRole("list", {
    name: "친구별 주고 받은 토마토",
  });
  expect(within(list).getAllByRole("listitem")).toHaveLength(30);
});

test("내 칭찬판 페이지가 많이 받은 칭찬 키워드를 보여준다", async () => {
  renderPage();

  const section = await screen.findByRole("region", {
    name: "많이 받은 칭찬",
  });
  expect(await within(section).findAllByRole("listitem")).not.toHaveLength(0);
});

test("배지 전체보기를 누르면 배지 컬렉션 화면으로 이동한다", async () => {
  const user = userEvent.setup();
  renderPage();

  await user.click(await screen.findByRole("button", { name: "전체보기" }));

  expect(push).toHaveBeenCalledWith("/my/badges");
});

test("탭바에서 홈과 친구를 누르면 각 화면으로 이동한다", async () => {
  const user = userEvent.setup();
  renderPage();

  await user.click(screen.getByRole("button", { name: "Home" }));
  await user.click(screen.getByRole("button", { name: "Friend" }));

  expect(push).toHaveBeenNthCalledWith(1, "/");
  expect(push).toHaveBeenNthCalledWith(2, "/friends");
});

test("계정 관리 버튼을 누르면 계정관리 시트가 열리고 닫을 수 있다", async () => {
  const user = userEvent.setup();
  renderPage();

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "계정 관리" }));

  const sheet = await screen.findByRole("dialog", { name: "계정관리" });
  expect(sheet).toBeInTheDocument();

  await user.keyboard("{Escape}");

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
