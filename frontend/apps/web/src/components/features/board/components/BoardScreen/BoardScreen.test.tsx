import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, it, vi } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { BOARD_ENDPOINTS } from "../../constants/url";
import BoardScreen from "./BoardScreen";

const onMenuClick = vi.fn<() => void>();
const onTabSelect = vi.fn<(tab: string) => void>();

const renderScreen = (children?: React.ReactNode) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <BoardScreen onMenuClick={onMenuClick} onTabSelect={onTabSelect}>
        {children}
      </BoardScreen>
    </QueryClientProvider>,
  );
};

const mockStamps = (totalCount: number) =>
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.stampsPath), () =>
      HttpResponse.json({ content: [], totalCount, page: 0, size: 20 }),
    ),
  );

it("totalCount로 전체 토마토 N개를 보여준다 (F-30)", async () => {
  mockStamps(27);
  renderScreen();

  expect(await screen.findByText("27개")).toBeInTheDocument();
  expect(screen.getByText(/내 상자 속 전체 토마토/)).toBeInTheDocument();
});

it("20칸 격자 틀과 알림 배너 빈 슬롯이 있다 (F-30)", async () => {
  mockStamps(0);
  renderScreen();

  await screen.findByText("0개");
  const grid = screen.getByRole("list", { name: "토마토 상자" });
  expect(within(grid).getAllByRole("listitem")).toHaveLength(20);
  expect(screen.getByTestId("board-notice-slot")).toBeEmptyDOMElement();
});

it("children을 섹션 영역에 렌더링한다", async () => {
  mockStamps(1);
  renderScreen(<p>배지 컬렉션 자리</p>);

  expect(await screen.findByText("배지 컬렉션 자리")).toBeInTheDocument();
});

it("My 탭이 선택되어 있고 탭과 메뉴 콜백을 호출한다", async () => {
  const user = userEvent.setup();
  mockStamps(1);
  renderScreen();
  const nav = await screen.findByRole("navigation", { name: "하단 메뉴" });

  expect(within(nav).getByRole("button", { name: "My" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await user.click(within(nav).getByRole("button", { name: "Home" }));
  expect(onTabSelect).toHaveBeenCalledWith("home");

  await user.click(screen.getByRole("button", { name: "계정 관리" }));
  expect(onMenuClick).toHaveBeenCalledTimes(1);
});

it("로딩 중에도 탭바가 보인다", () => {
  renderScreen();

  expect(screen.getByRole("status")).toHaveTextContent(
    "칭찬판을 불러오고 있어요.",
  );
  expect(
    screen.getByRole("navigation", { name: "하단 메뉴" }),
  ).toBeInTheDocument();
});

it("조회 실패 시 안내 후 다시 시도로 불러온다", async () => {
  const user = userEvent.setup();
  let calls = 0;
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.stampsPath), () => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json(
            { name: "INTERNAL_SERVER_ERROR", message: "error" },
            { status: 500 },
          )
        : HttpResponse.json({ content: [], totalCount: 4, page: 0, size: 20 });
    }),
  );
  renderScreen();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "칭찬판을 불러오지 못했어요.",
  );

  await user.click(screen.getByRole("button", { name: "다시 시도" }));

  expect(await screen.findByText("4개")).toBeInTheDocument();
});
