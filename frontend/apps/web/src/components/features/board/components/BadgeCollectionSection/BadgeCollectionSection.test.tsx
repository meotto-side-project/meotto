import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, it, vi } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { setBadgesMockScenario } from "@/mocks/handlers/badges";
import { server } from "@/mocks/server";

import { BOARD_ENDPOINTS } from "../../constants/url";
import BadgeCollectionSection from "./BadgeCollectionSection";

beforeEach(() => setBadgesMockScenario("partial"));

const renderSection = (
  handlers: { onViewAll?: () => void; onShare?: (type: string) => void } = {},
) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <BadgeCollectionSection
        onViewAll={handlers.onViewAll ?? vi.fn()}
        onShare={handlers.onShare ?? vi.fn()}
      />
    </QueryClientProvider>,
  );
};

it("배지 6개를 시안 순서의 타일로 보여준다 (F-31)", async () => {
  renderSection();

  const grid = await screen.findByRole("list", { name: "배지 목록" });
  const tiles = within(grid).getAllByRole("button");
  expect(tiles.map((tile) => tile.getAttribute("aria-label"))).toEqual([
    "케찹 배지, 획득",
    "파스타 배지, 획득",
    "토마토주스 배지, 획득",
    "피자 배지, 잠김",
    "샐러드 배지, 잠김",
    "햄버거 배지, 잠김",
  ]);
});

it("획득 배지는 이미지, 잠금 배지는 이미지 없이 이름 라벨을 보여준다 (F-31)", async () => {
  renderSection();

  const grid = await screen.findByRole("list", { name: "배지 목록" });
  const items = within(grid).getAllByRole("listitem");
  expect(items[0]?.querySelector("img")).not.toBeNull();
  expect(items[3]?.querySelector("img")).toBeNull();
  expect(items[3]).toHaveTextContent("피자");
});

it("전부 잠금이면 이미지 없이 6개 모두 잠금 타일이다", async () => {
  setBadgesMockScenario("none");
  renderSection();

  const grid = await screen.findByRole("list", { name: "배지 목록" });
  expect(grid.querySelectorAll("img")).toHaveLength(0);
  expect(within(grid).getAllByRole("button", { name: /잠김$/ })).toHaveLength(
    6,
  );
});

it("전부 획득이면 6개 모두 이미지가 있다", async () => {
  setBadgesMockScenario("all");
  renderSection();

  const grid = await screen.findByRole("list", { name: "배지 목록" });
  expect(grid.querySelectorAll("img")).toHaveLength(6);
  expect(within(grid).getAllByRole("button", { name: /획득$/ })).toHaveLength(
    6,
  );
});

it("전체보기를 누르면 onViewAll이 호출된다 (F-31)", async () => {
  const user = userEvent.setup();
  const onViewAll = vi.fn();
  renderSection({ onViewAll });

  await user.click(screen.getByRole("button", { name: "전체보기" }));

  expect(onViewAll).toHaveBeenCalledOnce();
});

it("획득 배지를 누르면 상세 모달이 열리고 닫을 수 있다 (F-31)", async () => {
  const user = userEvent.setup();
  renderSection();

  await user.click(
    await screen.findByRole("button", { name: "파스타 배지, 획득" }),
  );

  expect(
    screen.getByRole("dialog", { name: "파스타 배지" }),
  ).toBeInTheDocument();
  expect(
    screen.getByText("토마토를 10개 전달해서 받은 파스타 배지"),
  ).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "닫기" }));

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("잠금 타일을 누르면 잠금 상태의 상세 모달이 열린다 (F-31)", async () => {
  const user = userEvent.setup();
  renderSection();

  await user.click(
    await screen.findByRole("button", { name: "피자 배지, 잠김" }),
  );

  expect(screen.getByRole("dialog", { name: "피자 배지" })).toBeInTheDocument();
  expect(
    screen.getByText("토마토를 20번 주고받으면 받을 수 있어요"),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "내 배지 공유하기" }),
  ).toBeDisabled();
});

it("모달에서 공유하면 해당 배지 타입으로 onShare가 호출된다", async () => {
  const user = userEvent.setup();
  const onShare = vi.fn();
  renderSection({ onShare });

  await user.click(
    await screen.findByRole("button", { name: "케찹 배지, 획득" }),
  );
  await user.click(screen.getByRole("button", { name: "내 배지 공유하기" }));

  expect(onShare).toHaveBeenCalledExactlyOnceWith("KETCHUP");
});

it("내 배지 공유하기를 누르면 공유 시트가 열리고 닫으면 상세 모달로 돌아온다 (F-35)", async () => {
  const user = userEvent.setup();
  renderSection();

  await user.click(
    await screen.findByRole("button", { name: "케찹 배지, 획득" }),
  );
  await user.click(screen.getByRole("button", { name: "내 배지 공유하기" }));

  const sheet = screen.getByRole("dialog", { name: "내 배지 공유하기" });
  expect(within(sheet).getByText("케찹")).toBeInTheDocument();
  expect(
    screen.getByRole("dialog", { name: "케찹 배지", hidden: true }),
  ).toBeInTheDocument();

  await user.click(within(sheet).getByRole("button", { name: "닫기" }));

  expect(
    screen.queryByRole("dialog", { name: "내 배지 공유하기" }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("dialog", { name: "케찹 배지" })).toBeInTheDocument();
});

it("공유 시트에서 Escape는 시트만 닫는다 (F-35)", async () => {
  const user = userEvent.setup();
  renderSection();

  await user.click(
    await screen.findByRole("button", { name: "케찹 배지, 획득" }),
  );
  await user.click(screen.getByRole("button", { name: "내 배지 공유하기" }));
  await user.keyboard("{Escape}");

  expect(
    screen.queryByRole("dialog", { name: "내 배지 공유하기" }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("dialog", { name: "케찹 배지" })).toBeInTheDocument();
});

it("불러오는 동안 안내 문구를 보여준다", () => {
  renderSection();

  expect(screen.getByRole("status")).toHaveTextContent(
    "배지를 불러오고 있어요.",
  );
});

it("불러오지 못하면 오류 문구와 다시 시도 버튼을 보여주고 재시도하면 복구된다", async () => {
  const user = userEvent.setup();
  server.use(
    http.get(
      apiUrl(BOARD_ENDPOINTS.badges),
      () =>
        HttpResponse.json({ name: "INTERNAL", message: "x" }, { status: 500 }),
      { once: true },
    ),
  );
  renderSection();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "배지를 불러오지 못했어요.",
  );

  await user.click(screen.getByRole("button", { name: "다시 시도" }));

  expect(
    await screen.findByRole("list", { name: "배지 목록" }),
  ).toBeInTheDocument();
});

it("불러온 뒤 재조회가 실패해도 목록과 열린 모달을 유지한다 (F-31)", async () => {
  const user = userEvent.setup();
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <BadgeCollectionSection onViewAll={vi.fn()} />
    </QueryClientProvider>,
  );
  await user.click(
    await screen.findByRole("button", { name: "케찹 배지, 획득" }),
  );
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.badges), () => HttpResponse.error()),
  );

  await client.refetchQueries();

  expect(screen.getByRole("dialog", { name: "케찹 배지" })).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
