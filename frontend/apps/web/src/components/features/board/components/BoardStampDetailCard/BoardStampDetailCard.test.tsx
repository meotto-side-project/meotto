import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, it, vi } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { BOARD_ENDPOINTS } from "../../constants/url";
import { type BoardStampDetail } from "../../schemas/board";
import BoardStampDetailCard from "./BoardStampDetailCard";

const detail = (
  overrides: Partial<BoardStampDetail> = {},
): BoardStampDetail => ({
  id: 7,
  senderNickname: "김지운",
  keywords: ["재미있어요", "다정해요"],
  message: "늘 먼저 하는 모습이 멋있어",
  createdAt: "2026-09-20T23:59:59",
  ...overrides,
});

const mockDetail = (body: BoardStampDetail) =>
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.stampDetail(7)), () =>
      HttpResponse.json(body),
    ),
  );

const renderCard = () => {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <BoardStampDetailCard stampId={7} />
    </QueryClientProvider>,
  );
};

it("날짜, From 이름, 키워드 칩, 메시지를 모두 보여준다 (F-34)", async () => {
  mockDetail(detail());
  renderCard();

  expect(await screen.findByText("2026. 09. 20")).toBeInTheDocument();
  expect(screen.getByText("From")).toBeInTheDocument();
  expect(screen.getByText("김지운")).toBeInTheDocument();
  expect(
    screen.getAllByRole("listitem").map((item) => item.textContent),
  ).toEqual(["재미있어요", "다정해요"]);
  expect(screen.getByText("늘 먼저 하는 모습이 멋있어")).toBeInTheDocument();
});

it("키워드가 없으면 칩 영역을 통째로 숨긴다 (F-34)", async () => {
  mockDetail(detail({ keywords: [] }));
  renderCard();

  expect(await screen.findByText("김지운")).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
  expect(screen.getByText("늘 먼저 하는 모습이 멋있어")).toBeInTheDocument();
});

it("메시지가 없으면 메시지 영역을 숨긴다 (F-34)", async () => {
  mockDetail(detail({ message: null }));
  renderCard();

  expect(await screen.findByText("김지운")).toBeInTheDocument();
  expect(
    screen.queryByText("늘 먼저 하는 모습이 멋있어"),
  ).not.toBeInTheDocument();
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(
    screen.getByRole("region", { name: "도장 상세" }).querySelectorAll("p"),
  ).toHaveLength(1);
});

it("보낸 사람이 없으면 From 옆에 익명의 토마토를 보여준다 (F-34)", async () => {
  mockDetail(detail({ senderNickname: null }));
  renderCard();

  const from = await screen.findByText("From");
  expect(from.parentElement).toHaveTextContent("From익명의 토마토");
  expect(screen.queryByText("김지운")).not.toBeInTheDocument();
});

it("열리면 카드가 화면 안으로 스크롤된다 (F-34)", () => {
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  mockDetail(detail());
  renderCard();

  expect(scrollIntoView).toHaveBeenCalledWith({
    block: "nearest",
    behavior: "smooth",
  });
});

it("조회 중에는 로딩을 보여준다", () => {
  mockDetail(detail());
  renderCard();

  expect(screen.getByRole("status")).toHaveTextContent(
    "도장 상세를 불러오고 있어요.",
  );
});

it("404여도 한 번만 요청하고 알림과 다시 시도 버튼을 보여준다", async () => {
  const user = userEvent.setup();
  let calls = 0;
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.stampDetail(7)), () => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json(
            { name: "STAMP_NOT_FOUND", message: "not found" },
            { status: 404 },
          )
        : HttpResponse.json(detail());
    }),
  );
  renderCard();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "도장 상세를 불러오지 못했어요.",
  );
  expect(calls).toBe(1);

  await user.click(screen.getByRole("button", { name: "다시 시도" }));

  expect(await screen.findByText("김지운")).toBeInTheDocument();
});
