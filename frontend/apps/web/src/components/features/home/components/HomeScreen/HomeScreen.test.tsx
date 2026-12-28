import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, it, vi } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { resetHomeMockState, setHomeMockScenario } from "@/mocks/handlers/home";
import { server } from "@/mocks/server";

import { HOME_ENDPOINTS } from "../../constants/url";
import HomeScreen from "./HomeScreen";

const push = vi.fn<(path: string) => void>();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const onAddClick = vi.fn<() => void>();

const renderScreen = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <HomeScreen onAddClick={onAddClick} />
    </QueryClientProvider>,
  );
};

const mockStatus = (body: object) =>
  server.use(
    http.get(apiUrl(HOME_ENDPOINTS.status), () => HttpResponse.json(body)),
  );

const shelf = (id: number, displayName: string | null) => ({
  id,
  displayName,
  read: true,
  createdAt: "2026-12-01T00:00:00",
});

beforeEach(() => {
  push.mockClear();
  onAddClick.mockClear();
  resetHomeMockState();
});

it("새 편지가 있으면 봉투와 New N 배지를 보여주고 박스는 숨긴다 (F-12)", async () => {
  setHomeMockScenario("newLetter");
  renderScreen();

  expect(
    await screen.findByRole("button", { name: "새 편지 열기" }),
  ).toBeInTheDocument();
  expect(screen.getByText("New")).toBeInTheDocument();
  expect(screen.getByText("3")).toBeInTheDocument();
  expect(
    screen.getByText("편지를 클릭해서 받은 토마토를 확인해보세요!"),
  ).toBeInTheDocument();
  expect(screen.queryByText(/나의 \d+월 토마토/)).not.toBeInTheDocument();
});

it("새 편지가 있으면 stampCount가 있어도 봉투가 우선이다 (F-12)", async () => {
  mockStatus({
    newLetterCount: 1,
    month: 12,
    stampCount: 5,
    shelves: [shelf(1, "김지운")],
  });
  renderScreen();

  expect(
    await screen.findByRole("button", { name: "새 편지 열기" }),
  ).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});

it("봉투를 누르면 /new-letters로 이동한다 (F-12)", async () => {
  const user = userEvent.setup();
  setHomeMockScenario("newLetter");
  renderScreen();

  await user.click(await screen.findByRole("button", { name: "새 편지 열기" }));

  expect(push).toHaveBeenCalledWith("/new-letters");
});

it("새 편지가 없고 이번 달 도장이 있으면 배지와 토마토 박스를 보여준다 (F-10)", async () => {
  mockStatus({
    newLetterCount: 0,
    month: 10,
    stampCount: 2,
    shelves: [shelf(1, "김지운"), shelf(2, "이토마")],
  });
  renderScreen();

  expect(await screen.findByText("나의 10월 토마토")).toBeInTheDocument();
  expect(screen.getByText("2")).toBeInTheDocument();
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(screen.getByText("김지운")).toBeInTheDocument();
  expect(screen.getByText("이토마")).toBeInTheDocument();
  expect(
    screen.queryByText("토마토 박스가 텅 비어있어요"),
  ).not.toBeInTheDocument();
});

it("배지의 월은 응답 month, N은 stampCount를 쓴다 (F-10)", async () => {
  mockStatus({
    newLetterCount: 0,
    month: 3,
    stampCount: 1,
    shelves: [shelf(1, "김지운")],
  });
  renderScreen();

  expect(await screen.findByText("나의 3월 토마토")).toBeInTheDocument();
  expect(screen.getByText("1")).toBeInTheDocument();
});

it("선반 한 줄에 최대 3개씩 놓고 넘치면 다음 선반으로 내린다 (F-10)", async () => {
  mockStatus({
    newLetterCount: 0,
    month: 12,
    stampCount: 7,
    shelves: Array.from({ length: 7 }, (_, i) => shelf(i + 1, `친구${i + 1}`)),
  });
  renderScreen();

  const lists = await screen.findAllByRole("list");
  expect(lists).toHaveLength(3);
  expect(within(lists[0]!).getAllByRole("listitem")).toHaveLength(3);
  expect(within(lists[1]!).getAllByRole("listitem")).toHaveLength(3);
  expect(within(lists[2]!).getAllByRole("listitem")).toHaveLength(1);
});

it("displayName이 null인 토마토는 이름표를 비우고 누군가 같은 문구를 쓰지 않는다 (F-10)", async () => {
  mockStatus({
    newLetterCount: 0,
    month: 12,
    stampCount: 2,
    shelves: [shelf(1, null), shelf(2, "김지운")],
  });
  renderScreen();

  const items = await screen.findAllByRole("listitem");
  expect(items[0]).toHaveTextContent("");
  expect(items[1]).toHaveTextContent("김지운");
  expect(screen.queryByText("누군가")).not.toBeInTheDocument();
  expect(screen.queryByText("------")).not.toBeInTheDocument();
});

it("새 편지도 이번 달 도장도 없으면 빈 상태를 보여준다 (F-11)", async () => {
  setHomeMockScenario("empty");
  renderScreen();

  expect(
    await screen.findByText("토마토 박스가 텅 비어있어요"),
  ).toBeInTheDocument();
  expect(
    screen.getByText(`나의 ${new Date().getMonth() + 1}월 토마토`),
  ).toBeInTheDocument();
  expect(screen.getByText("0")).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "새 편지 열기" }),
  ).not.toBeInTheDocument();
});

it("3상태 모두 탭바와 + 버튼이 보인다 (F-14)", async () => {
  for (const scenario of ["newLetter", "box", "empty"] as const) {
    setHomeMockScenario(scenario);
    const { unmount } = renderScreen();

    const nav = await screen.findByRole("navigation", { name: "하단 메뉴" });
    expect(within(nav).getByRole("button", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("button", { name: "친구에게 토마토 보내기" }),
    ).toBeInTheDocument();
    unmount();
  }
});

it("로딩 중에도 탭바와 + 버튼이 보인다", () => {
  renderScreen();

  expect(screen.getByRole("status")).toHaveTextContent("홈을 불러오고 있어요.");
  expect(
    screen.getByRole("navigation", { name: "하단 메뉴" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "친구에게 토마토 보내기" }),
  ).toBeInTheDocument();
});

it("+ 버튼을 누르면 onAddClick을 호출한다 (F-14)", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByText(/나의 \d+월 토마토/);

  await user.click(
    screen.getByRole("button", { name: "친구에게 토마토 보내기" }),
  );

  expect(onAddClick).toHaveBeenCalledTimes(1);
});

it("탭을 누르면 My와 Friend 라우트로 이동하고 Home은 이동하지 않는다", async () => {
  const user = userEvent.setup();
  renderScreen();
  const nav = await screen.findByRole("navigation", { name: "하단 메뉴" });

  await user.click(within(nav).getByRole("button", { name: "Home" }));
  expect(push).not.toHaveBeenCalled();

  await user.click(within(nav).getByRole("button", { name: "My" }));
  expect(push).toHaveBeenLastCalledWith("/my");

  await user.click(within(nav).getByRole("button", { name: "Friend" }));
  expect(push).toHaveBeenLastCalledWith("/friends");
});

it("조회 실패 시 안내 후 다시 시도로 불러온다", async () => {
  const user = userEvent.setup();
  let calls = 0;
  server.use(
    http.get(apiUrl(HOME_ENDPOINTS.status), () => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json(
            { name: "INTERNAL_SERVER_ERROR", message: "error" },
            { status: 500 },
          )
        : HttpResponse.json({
            newLetterCount: 0,
            month: 5,
            stampCount: 0,
            shelves: [],
          });
    }),
  );
  renderScreen();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "홈을 불러오지 못했어요.",
  );
  expect(
    screen.getByRole("navigation", { name: "하단 메뉴" }),
  ).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "다시 시도" }));

  expect(await screen.findByText("나의 5월 토마토")).toBeInTheDocument();
});
