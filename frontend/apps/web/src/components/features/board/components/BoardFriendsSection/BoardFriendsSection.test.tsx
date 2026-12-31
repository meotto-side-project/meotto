import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { TOMATO_FALLBACK_SRC } from "@/components/ui/Avatar/Avatar";
import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { boardQueryKeys } from "../../constants/queryKeys";
import { BOARD_ENDPOINTS } from "../../constants/url";
import { type BoardFriendsResponse } from "../../schemas/board";
import BoardFriendsSection from "./BoardFriendsSection";

const renderSection = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <BoardFriendsSection />
    </QueryClientProvider>,
  );
  return client;
};

const mockFriends = (friends: BoardFriendsResponse) =>
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.friends), () => HttpResponse.json(friends)),
  );

it("친구 이름과 주고받은 개수를 서버 순서대로 보여준다 (F-33)", async () => {
  mockFriends([
    {
      friendId: 2,
      nickname: "김지운",
      profileImageUrl: "https://images.meotto.test/profile/2.jpg",
      exchangeCount: 16,
    },
    {
      friendId: 3,
      nickname: "이토마",
      profileImageUrl: null,
      exchangeCount: 3,
    },
  ]);
  renderSection();

  const list = await screen.findByRole("list", {
    name: "친구별 주고 받은 토마토",
  });
  const items = within(list).getAllByRole("listitem");
  expect(items).toHaveLength(2);
  expect(items[0]).toHaveTextContent("김지운");
  expect(items[0]).toHaveTextContent("16개");
  expect(items[1]).toHaveTextContent("이토마");
  expect(items[1]).toHaveTextContent("3개");
  expect(
    screen.getByRole("heading", { name: "주고 받은 토마토" }),
  ).toBeInTheDocument();
});

it("프로필 이미지가 있으면 사진을, 없으면 기본 이미지로 대체한다", async () => {
  mockFriends([
    {
      friendId: 2,
      nickname: "김지운",
      profileImageUrl: "https://images.meotto.test/profile/2.jpg",
      exchangeCount: 16,
    },
    {
      friendId: 3,
      nickname: "이토마",
      profileImageUrl: null,
      exchangeCount: 3,
    },
  ]);
  renderSection();

  const photo = await screen.findByRole("img", { name: "김지운 프로필" });
  expect(photo).toHaveAttribute(
    "src",
    "https://images.meotto.test/profile/2.jpg",
  );
  const fallback = screen.getByRole("img", { name: "이토마 프로필" });
  expect(fallback).toHaveAttribute("src", TOMATO_FALLBACK_SRC);
});

it("친구 30명을 상위 N 제한 없이 모두 보여준다", async () => {
  mockFriends(
    Array.from({ length: 30 }, (_, index) => ({
      friendId: index + 1,
      nickname: `친구${index + 1}`,
      profileImageUrl: null,
      exchangeCount: 30 - index,
    })),
  );
  renderSection();

  const list = await screen.findByRole("list", {
    name: "친구별 주고 받은 토마토",
  });
  expect(within(list).getAllByRole("listitem")).toHaveLength(30);
  expect(within(list).getByText("친구30")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "전체보기" }),
  ).not.toBeInTheDocument();
});

it("로딩 중 안내를 보여준다", () => {
  renderSection();

  expect(screen.getByRole("status")).toHaveTextContent(
    "주고 받은 토마토를 불러오고 있어요.",
  );
});

it("친구가 없으면 빈 상태를 보여준다", async () => {
  mockFriends([]);
  renderSection();

  expect(
    await screen.findByText("아직 주고 받은 토마토가 없어요."),
  ).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});

it("조회 실패 시 안내 후 다시 시도로 불러온다", async () => {
  const user = userEvent.setup();
  let calls = 0;
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.friends), () => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json(
            { name: "INTERNAL_SERVER_ERROR", message: "error" },
            { status: 500 },
          )
        : HttpResponse.json([
            {
              friendId: 2,
              nickname: "김지운",
              profileImageUrl: null,
              exchangeCount: 16,
            },
          ]);
    }),
  );
  renderSection();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "주고 받은 토마토를 불러오지 못했어요.",
  );

  await user.click(screen.getByRole("button", { name: "다시 시도" }));

  expect(await screen.findByText("김지운")).toBeInTheDocument();
});

it("계약과 다른 응답이면 오류로 처리한다", async () => {
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.friends), () =>
      HttpResponse.json([{ friendId: "x" }]),
    ),
  );
  renderSection();

  expect(await screen.findByRole("alert")).toBeInTheDocument();
});

it("불러온 뒤 재조회가 실패해도 목록을 계속 보여준다", async () => {
  mockFriends([
    {
      friendId: 2,
      nickname: "김지운",
      profileImageUrl: null,
      exchangeCount: 16,
    },
  ]);
  const client = renderSection();
  expect(await screen.findByText("김지운")).toBeInTheDocument();

  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.friends), () =>
      HttpResponse.json(
        { name: "INTERNAL_SERVER_ERROR", message: "error" },
        { status: 500 },
      ),
    ),
  );
  await act(() =>
    client.refetchQueries({ queryKey: boardQueryKeys.friends() }),
  );

  expect(client.getQueryState(boardQueryKeys.friends())?.status).toBe("error");
  expect(screen.getByText("김지운")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
