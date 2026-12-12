import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, it, vi } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { resetFriendsMockState } from "@/mocks/handlers/friends";
import { server } from "@/mocks/server";

import FriendSearchScreen from "./FriendSearchScreen";

const renderScreen = (
  props: Partial<Parameters<typeof FriendSearchScreen>[0]> = {},
) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <FriendSearchScreen
        onCancel={() => {}}
        onTabSelect={() => {}}
        renderAction={(item) => (
          <span>{item.isFriend ? "친구" : "친구 추가"}</span>
        )}
        {...props}
      />
    </QueryClientProvider>,
  );

beforeEach(() => {
  resetFriendsMockState();
});

it("이름 검색 입력창과 취소 버튼을 보여주고 추천 친구 영역은 없다", () => {
  renderScreen();

  expect(screen.getByRole("img", { name: "멋토" })).toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "이름 검색" })).toHaveAttribute(
    "placeholder",
    "이름 검색",
  );
  expect(screen.getByRole("button", { name: "취소" })).toBeInTheDocument();
  expect(screen.queryByText("추천 친구")).not.toBeInTheDocument();
});

it("입력 전에는 지우기 버튼과 결과가 없다", () => {
  renderScreen();

  expect(
    screen.queryByRole("button", { name: "이름 검색 지우기" }),
  ).not.toBeInTheDocument();
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
});

it("이름으로 검색하면 모든 행에 이름과 @아이디를 보여준다", async () => {
  const user = userEvent.setup();
  renderScreen();

  await user.type(screen.getByRole("textbox", { name: "이름 검색" }), "tomato");

  const rows = await screen.findAllByRole("listitem");
  expect(rows).toHaveLength(2);
  expect(within(rows[0]).getByText("이토마")).toBeInTheDocument();
  expect(within(rows[0]).getByText("@tomato_lee")).toBeInTheDocument();
  expect(within(rows[1]).getByText("Tomato Kim")).toBeInTheDocument();
  expect(within(rows[1]).getByText("@kimtomato")).toBeInTheDocument();
  expect(screen.queryByText("추천 친구")).not.toBeInTheDocument();
});

it("@아이디로도 검색된다", async () => {
  const user = userEvent.setup();
  renderScreen();

  await user.type(
    screen.getByRole("textbox", { name: "이름 검색" }),
    "meotto_park",
  );

  const row = await screen.findByRole("listitem");
  expect(within(row).getByText("박멋토")).toBeInTheDocument();
  expect(within(row).getByText("@meotto_park")).toBeInTheDocument();
});

it("본인은 검색 결과에 나오지 않는다", async () => {
  const user = userEvent.setup();
  renderScreen();

  await user.type(screen.getByRole("textbox", { name: "이름 검색" }), "토마");

  const row = await screen.findByRole("listitem");
  expect(within(row).getByText("이토마")).toBeInTheDocument();
  expect(screen.queryByText("토마토")).not.toBeInTheDocument();
});

it("handle이 null이면 @ 없이 이름만 보여준다", async () => {
  server.use(
    http.get(apiUrl("/api/friends/search"), () =>
      HttpResponse.json([
        {
          id: 9,
          nickname: "무명",
          handle: null,
          profileImageUrl: null,
          isFriend: false,
        },
      ]),
    ),
  );
  const user = userEvent.setup();
  renderScreen();

  await user.type(screen.getByRole("textbox", { name: "이름 검색" }), "무명");

  const row = await screen.findByRole("listitem");
  expect(within(row).getByText("무명")).toBeInTheDocument();
  expect(row).not.toHaveTextContent("@");
});

it("trailing 슬롯에 isFriend 상태별 요소를 렌더링한다", async () => {
  const user = userEvent.setup();
  renderScreen();

  await user.type(screen.getByRole("textbox", { name: "이름 검색" }), "tomato");

  const rows = await screen.findAllByRole("listitem");
  expect(within(rows[0]).getByText("친구")).toBeInTheDocument();
  expect(within(rows[1]).getByText("친구 추가")).toBeInTheDocument();
});

it("결과가 없으면 안내 문구를 보여준다", async () => {
  const user = userEvent.setup();
  renderScreen();

  await user.type(
    screen.getByRole("textbox", { name: "이름 검색" }),
    "없는사람",
  );

  expect(await screen.findByText("검색 결과가 없어요.")).toBeInTheDocument();
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
});

it("검색 중에는 로딩 문구를 보여주고 결과가 오면 사라진다", async () => {
  server.use(
    http.get(apiUrl("/api/friends/search"), async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      return HttpResponse.json([]);
    }),
  );
  const user = userEvent.setup();
  renderScreen();

  await user.type(screen.getByRole("textbox", { name: "이름 검색" }), "지");

  expect(await screen.findByText("검색 중이에요.")).toBeInTheDocument();
  expect(screen.queryByText("검색 결과가 없어요.")).not.toBeInTheDocument();
  expect(await screen.findByText("검색 결과가 없어요.")).toBeInTheDocument();
  expect(screen.queryByText("검색 중이에요.")).not.toBeInTheDocument();
});

it("입력이 비어 있으면 로딩, 결과 없음, 에러 문구가 없다", () => {
  renderScreen();

  expect(screen.queryByText("검색 중이에요.")).not.toBeInTheDocument();
  expect(screen.queryByText("검색 결과가 없어요.")).not.toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("검색이 실패하면 에러 문구를 보여주고 다시 시도로 복구한다", async () => {
  let fail = true;
  server.use(
    http.get(apiUrl("/api/friends/search"), () =>
      fail
        ? HttpResponse.json({ name: "INTERNAL_ERROR" }, { status: 500 })
        : HttpResponse.json([
            {
              id: 3,
              nickname: "이토마",
              handle: "tomato_lee",
              profileImageUrl: null,
              isFriend: false,
            },
          ]),
    ),
  );
  const user = userEvent.setup();
  renderScreen();

  await user.type(screen.getByRole("textbox", { name: "이름 검색" }), "토마");

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "검색하지 못했어요.",
  );
  expect(screen.queryByText("검색 결과가 없어요.")).not.toBeInTheDocument();

  fail = false;
  await user.click(screen.getByRole("button", { name: "다시 시도" }));

  expect(await screen.findByText("이토마")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("지우기(X)를 누르면 입력과 결과가 초기화된다", async () => {
  const user = userEvent.setup();
  renderScreen();
  const input = screen.getByRole("textbox", { name: "이름 검색" });

  await user.type(input, "토마");
  await screen.findAllByRole("listitem");
  await user.click(screen.getByRole("button", { name: "이름 검색 지우기" }));

  expect(input).toHaveValue("");
  expect(input).toHaveFocus();
  expect(
    screen.queryByRole("button", { name: "이름 검색 지우기" }),
  ).not.toBeInTheDocument();
  await vi.waitFor(() =>
    expect(screen.queryAllByRole("listitem")).toHaveLength(0),
  );
});

it("입력을 모두 지우면 디바운스를 기다리지 않고 이전 결과를 바로 숨긴다", async () => {
  const user = userEvent.setup();
  renderScreen();
  const input = screen.getByRole("textbox", { name: "이름 검색" });

  await user.type(input, "토마");
  await screen.findAllByRole("listitem");
  await user.clear(input);

  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
});

it("취소를 누르면 onCancel이 호출된다", async () => {
  const user = userEvent.setup();
  const onCancel = vi.fn();
  renderScreen({ onCancel });

  await user.click(screen.getByRole("button", { name: "취소" }));

  expect(onCancel).toHaveBeenCalledOnce();
});

it("하단 탭은 Friend가 선택 상태이고, 다른 탭을 누르면 onTabSelect로 알린다", async () => {
  const user = userEvent.setup();
  const onTabSelect = vi.fn();
  renderScreen({ onTabSelect });

  const nav = screen.getByRole("navigation", { name: "하단 메뉴" });
  expect(within(nav).getByRole("button", { name: "Friend" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await user.click(within(nav).getByRole("button", { name: "Home" }));

  expect(onTabSelect).toHaveBeenCalledWith("home");
});
