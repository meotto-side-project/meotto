import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, it, vi } from "vitest";

import { FRIEND_ENDPOINTS } from "@/lib/friends/constants/url";
import { apiUrl } from "@/mocks/apiUrl";
import { resetFriendsMockState } from "@/mocks/handlers/friends";
import { server } from "@/mocks/server";

import FriendsScreen from "./FriendsScreen";

const push = vi.fn<(path: string) => void>();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const renderScreen = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <FriendsScreen />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  push.mockClear();
  resetFriendsMockState();
});

it("최근 추가순 사진·이름·@아이디와 칭찬판 링크를 표시한다 (F-52)", async () => {
  renderScreen();
  const list = await screen.findByRole("list", { name: "친구 목록" });
  const rows = within(list).getAllByRole("listitem");
  expect(rows).toHaveLength(2);
  expect(rows[0]).toHaveTextContent("이토마@tomato_lee");
  expect(rows[1]).toHaveTextContent("김지운@jiwoon");
  expect(within(rows[0]!).getByRole("link")).toHaveAttribute(
    "href",
    "/friends/3",
  );
  expect(within(rows[1]!).getByRole("img")).toHaveAttribute(
    "src",
    "https://images.meotto.test/profile/2.jpg",
  );
  expect(screen.queryByText("전체보기")).not.toBeInTheDocument();
  expect(screen.queryByText(/개$/)).not.toBeInTheDocument();
});

it("친구가 없으면 빈 상태를 보여준다", async () => {
  server.use(
    http.get(apiUrl(FRIEND_ENDPOINTS.list), () => HttpResponse.json([])),
  );
  renderScreen();
  expect(await screen.findByText(/아직 친구가 없어요/)).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});

it("실패 안내 후 다시 시도로 목록을 불러온다", async () => {
  let calls = 0;
  server.use(
    http.get(apiUrl(FRIEND_ENDPOINTS.list), () => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json(
            { name: "INTERNAL_SERVER_ERROR", message: "error" },
            { status: 500 },
          )
        : HttpResponse.json([
            {
              id: 2,
              nickname: "김지운",
              handle: "jiwoon",
              profileImageUrl: null,
            },
          ]);
    }),
  );
  const user = userEvent.setup();
  renderScreen();
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "친구 목록을 불러오지 못했어요.",
  );
  await user.click(screen.getByRole("button", { name: "다시 시도" }));
  expect(await screen.findByRole("link", { name: /김지운/ })).toHaveAttribute(
    "href",
    "/friends/2",
  );
  expect(calls).toBe(2);
});

it("계약에 맞지 않는 응답을 오류로 표시한다", async () => {
  server.use(
    http.get(apiUrl(FRIEND_ENDPOINTS.list), () =>
      HttpResponse.json([{ id: "invalid", nickname: "김지운" }]),
    ),
  );
  renderScreen();
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(screen.queryByText(/아직 친구가 없어요/)).not.toBeInTheDocument();
});

it("null 프로필·아이디도 목록 표시를 막지 않는다", async () => {
  server.use(
    http.get(apiUrl(FRIEND_ENDPOINTS.list), () =>
      HttpResponse.json([
        { id: 2, nickname: "김지운", handle: null, profileImageUrl: null },
      ]),
    ),
  );
  renderScreen();
  expect(await screen.findByRole("link", { name: /김지운/ })).toHaveAttribute(
    "href",
    "/friends/2",
  );
  expect(screen.queryByText("@null")).not.toBeInTheDocument();
});

it("검색·친구 추가는 검색 경로, Home은 홈으로 연결한다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("list");
  await user.click(screen.getByRole("button", { name: "친구 이름 검색" }));
  await user.click(screen.getByRole("button", { name: "친구 추가하기" }));
  expect(push).toHaveBeenNthCalledWith(1, "/friends/search");
  expect(push).toHaveBeenNthCalledWith(2, "/friends/search");
  await user.click(screen.getByRole("button", { name: "Home" }));
  expect(push).toHaveBeenLastCalledWith("/");
});
