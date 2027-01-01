import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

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

it("도장이 없으면 20칸이 모두 빈 도장이고 알림 배너 빈 슬롯이 있다 (F-30)", async () => {
  mockStamps(0);
  renderScreen();

  await screen.findByText("0개");
  const grid = screen.getByRole("list", { name: "토마토 상자 1번째 판" });
  expect(within(grid).queryAllByRole("listitem")).toHaveLength(0);
  expect(within(grid).getAllByRole("listitem", { hidden: true })).toHaveLength(
    20,
  );
  expect(screen.getByTestId("board-notice-slot")).toBeEmptyDOMElement();
});

const stamp = (id: number, read: boolean) => ({
  id,
  senderNickname: null,
  read,
  createdAt: "2026-09-01T00:00:00",
});

it("안 읽은 도장은 파랑, 읽은 도장은 빨강, 남은 칸은 빈 도장이고 총 개수는 둘의 합이다 (F-30)", async () => {
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.stampsPath), () =>
      HttpResponse.json({
        content: [
          ...[1, 2, 3, 4, 5].map((id) => stamp(id, true)),
          ...[6, 7, 8].map((id) => stamp(id, false)),
        ],
        totalCount: 8,
        page: 0,
        size: 20,
      }),
    ),
  );
  renderScreen();

  expect(await screen.findByText("8개")).toBeInTheDocument();
  const grid = screen.getByRole("list", { name: "토마토 상자 1번째 판" });
  expect(within(grid).getAllByText("읽지 않은 도장")).toHaveLength(3);
  expect(within(grid).getAllByText("읽은 도장")).toHaveLength(5);
  expect(countEmptyCells(grid)).toBe(12);
});

const countEmptyCells = (grid: HTMLElement) =>
  within(grid).getAllByRole("listitem", { hidden: true }).length -
  within(grid).queryAllByRole("listitem").length;

const scrollToPage = (page: number) => {
  const carousel = screen.getByRole("region", { name: "토마토 상자 판 목록" });
  Object.defineProperty(carousel, "clientWidth", {
    configurable: true,
    value: 300,
  });
  carousel.scrollLeft = page * 300;
  fireEvent.scroll(carousel);
};

describe("20칸을 넘으면 다음 판으로 넘어간다 (F-30)", () => {
  it("47개면 3판이 있고 키보드로 포커스할 수 있는 스와이프 영역이다", async () => {
    renderScreen();

    expect(await screen.findByText("47개")).toBeInTheDocument();
    const carousel = screen.getByRole("region", {
      name: "토마토 상자 판 목록",
    });
    expect(carousel).toHaveAttribute("tabindex", "0");
    expect(within(carousel).getAllByRole("group")).toHaveLength(3);
    expect(screen.getByRole("group", { name: "1/3판" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "3/3판" })).toBeInTheDocument();
  });

  it("20개가 정확히 차면 빈 판을 더 만들지 않는다", async () => {
    mockStamps(20);
    renderScreen();

    await screen.findByText("20개");
    expect(screen.getAllByRole("group")).toHaveLength(1);
  });

  it("스크롤로 판이 바뀌면 그 판의 도장을 불러온다", async () => {
    renderScreen();
    await screen.findByText("47개");
    const lastSlide = screen.getByRole("group", { name: "3/3판" });
    expect(countEmptyCells(lastSlide)).toBe(20);

    scrollToPage(2);

    expect(
      await within(lastSlide).findAllByText("읽지 않은 도장"),
    ).toHaveLength(7);
    expect(countEmptyCells(lastSlide)).toBe(13);
  });

  it("첫 판은 읽은 도장 20개이고 둘째 판에서 읽음과 안 읽음이 섞인다", async () => {
    renderScreen();
    await screen.findByText("47개");
    const first = screen.getByRole("group", { name: "1/3판" });
    expect(within(first).getAllByText("읽은 도장")).toHaveLength(20);

    const second = screen.getByRole("group", { name: "2/3판" });
    expect(await within(second).findAllByText("읽은 도장")).toHaveLength(17);
    expect(within(second).getAllByText("읽지 않은 도장")).toHaveLength(3);
  });

  it("다음 판 조회가 실패하면 그 판에서 다시 시도할 수 있다", async () => {
    const user = userEvent.setup();
    let secondPageCalls = 0;
    server.use(
      http.get(apiUrl(BOARD_ENDPOINTS.stampsPath), ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get("page"));
        if (page === 0) {
          return HttpResponse.json({
            content: [],
            totalCount: 27,
            page: 0,
            size: 20,
          });
        }
        secondPageCalls += 1;
        return secondPageCalls === 1
          ? HttpResponse.json(
              { name: "INTERNAL_SERVER_ERROR", message: "error" },
              { status: 500 },
            )
          : HttpResponse.json({
              content: [stamp(21, true)],
              totalCount: 27,
              page: 1,
              size: 20,
            });
      }),
    );
    renderScreen();

    const second = await screen.findByRole("group", { name: "2/2판" });
    expect(await within(second).findByRole("alert")).toHaveTextContent(
      "칭찬판을 불러오지 못했어요.",
    );

    await user.click(within(second).getByRole("button", { name: "다시 시도" }));

    expect(await within(second).findByText("읽은 도장")).toBeInTheDocument();
  });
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

it("처음 들어오면 첫 판을 한 번만 요청한다", async () => {
  const requestedPages: string[] = [];
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.stampsPath), ({ request }) => {
      requestedPages.push(new URL(request.url).searchParams.get("page") ?? "");
      return HttpResponse.json({
        content: [],
        totalCount: 45,
        page: 0,
        size: 20,
      });
    }),
  );
  renderScreen();

  await screen.findByText("45개");
  await screen.findAllByRole("group");
  await new Promise((resolve) => setTimeout(resolve, 50));

  expect(requestedPages.filter((page) => page === "0")).toHaveLength(1);
});

describe("도장을 탭하면 상세 카드가 열린다 (F-34)", () => {
  const stampsWithIds = (ids: number[]) =>
    server.use(
      http.get(apiUrl(BOARD_ENDPOINTS.stampsPath), () =>
        HttpResponse.json({
          content: ids.map((id) => stamp(id, true)),
          totalCount: ids.length,
          page: 0,
          size: 20,
        }),
      ),
      http.get(apiUrl(`${BOARD_ENDPOINTS.stampsPath}/:stampId`), ({ params }) =>
        HttpResponse.json({
          id: Number(params.stampId),
          senderNickname: `보낸이${String(params.stampId)}`,
          keywords: ["재미있어요"],
          message: null,
          createdAt: "2026-09-20T00:00:00",
        }),
      ),
    );

  const stampButtons = async () => {
    await screen.findAllByText("읽은 도장");
    const grid = screen.getByRole("list", { name: "토마토 상자 1번째 판" });
    return within(grid).getAllByRole("button");
  };

  it("탭한 도장만 강조되고 나머지는 흐려지며 카드가 열린다", async () => {
    const user = userEvent.setup();
    stampsWithIds([1, 2, 3]);
    renderScreen();

    const buttons = await stampButtons();
    expect(screen.queryByRole("region", { name: "도장 상세" })).toBeNull();

    await user.click(buttons[1]);

    expect(await screen.findByText("보낸이2")).toBeInTheDocument();
    expect(buttons[1]).toHaveAttribute("aria-pressed", "true");
    expect(buttons[1]).toHaveAttribute("data-dimmed", "false");
    expect(buttons[0]).toHaveAttribute("aria-pressed", "false");
    expect(buttons[0]).toHaveAttribute("data-dimmed", "true");
    expect(buttons[2]).toHaveAttribute("data-dimmed", "true");
  });

  it("같은 도장을 다시 탭하면 닫히고 흐림도 풀린다", async () => {
    const user = userEvent.setup();
    stampsWithIds([1, 2, 3]);
    renderScreen();
    const buttons = await stampButtons();

    await user.click(buttons[1]);
    await screen.findByText("보낸이2");
    await user.click(buttons[1]);

    expect(screen.queryByRole("region", { name: "도장 상세" })).toBeNull();
    buttons.forEach((button) => {
      expect(button).toHaveAttribute("aria-pressed", "false");
      expect(button).toHaveAttribute("data-dimmed", "false");
    });
  });

  it("다른 도장을 탭하면 그 도장으로 전환된다", async () => {
    const user = userEvent.setup();
    stampsWithIds([1, 2, 3]);
    renderScreen();
    const buttons = await stampButtons();

    await user.click(buttons[0]);
    await screen.findByText("보낸이1");
    await user.click(buttons[2]);

    expect(await screen.findByText("보낸이3")).toBeInTheDocument();
    expect(screen.queryByText("보낸이1")).not.toBeInTheDocument();
    expect(buttons[2]).toHaveAttribute("aria-pressed", "true");
    expect(buttons[0]).toHaveAttribute("aria-pressed", "false");
  });

  it("카드는 격자 아래에 열린다", async () => {
    const user = userEvent.setup();
    stampsWithIds([1]);
    renderScreen();

    await user.click((await stampButtons())[0]);

    const card = await screen.findByRole("region", { name: "도장 상세" });
    const carousel = screen.getByRole("region", {
      name: "토마토 상자 판 목록",
    });
    expect(
      carousel.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
