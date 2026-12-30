import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import {
  resetBadgesMockState,
  setBadgesMockScenario,
} from "@/mocks/handlers/badges";

import BadgeCollectionScreen from "./BadgeCollectionScreen";

beforeEach(resetBadgesMockState);

const renderScreen = (
  handlers: { onBack?: () => void; onShare?: (type: string) => void } = {},
) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <BadgeCollectionScreen
        onBack={handlers.onBack ?? vi.fn()}
        onShare={handlers.onShare ?? vi.fn()}
      />
    </QueryClientProvider>,
  );
};

it("제목 '배지 컬렉션'과 배지 6개 타일을 보여준다 (F-31)", async () => {
  renderScreen();

  expect(
    screen.getByRole("heading", { level: 1, name: "배지 컬렉션" }),
  ).toBeInTheDocument();
  const grid = await screen.findByRole("list", { name: "배지 목록" });
  expect(within(grid).getAllByRole("listitem")).toHaveLength(6);
});

it("3열 격자로 배치한다 (F-31)", async () => {
  renderScreen();

  const grid = await screen.findByRole("list", { name: "배지 목록" });
  expect(grid).toHaveClass("grid-cols-3");
});

it("획득하지 못한 배지는 이미지 없는 잠금 타일이다 (F-31)", async () => {
  renderScreen();

  const locked = await screen.findByRole("button", {
    name: "햄버거 배지, 잠김",
  });
  expect(locked.querySelector("img")).toBeNull();
  expect(locked.querySelector("svg")).not.toBeNull();
  expect(locked).toHaveTextContent("햄버거");

  const acquired = screen.getByRole("button", { name: "케찹 배지, 획득" });
  expect(acquired.querySelector("img")).not.toBeNull();
});

it("전부 잠금이어도 6개 타일을 모두 보여준다", async () => {
  setBadgesMockScenario("none");
  renderScreen();

  const grid = await screen.findByRole("list", { name: "배지 목록" });
  expect(within(grid).getAllByRole("button", { name: /잠김$/ })).toHaveLength(
    6,
  );
});

it("뒤로가기를 누르면 onBack이 호출된다 (F-31)", async () => {
  const user = userEvent.setup();
  const onBack = vi.fn();
  renderScreen({ onBack });

  await user.click(screen.getByRole("button", { name: "뒤로가기" }));

  expect(onBack).toHaveBeenCalledOnce();
});

it("타일을 누르면 상세 모달이 열리고 Esc로 닫힌다 (F-31)", async () => {
  const user = userEvent.setup();
  renderScreen();

  await user.click(
    await screen.findByRole("button", { name: "토마토주스 배지, 획득" }),
  );
  expect(
    screen.getByRole("dialog", { name: "토마토주스 배지" }),
  ).toBeInTheDocument();

  await user.keyboard("{Escape}");

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("모달을 닫으면 눌렀던 타일로 포커스가 돌아간다", async () => {
  const user = userEvent.setup();
  renderScreen();
  const tile = await screen.findByRole("button", { name: "파스타 배지, 획득" });

  await user.click(tile);
  await user.click(screen.getByRole("button", { name: "닫기" }));

  expect(tile).toHaveFocus();
});
