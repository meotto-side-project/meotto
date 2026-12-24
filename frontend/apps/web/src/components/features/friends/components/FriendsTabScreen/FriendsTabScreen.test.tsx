import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import FriendsTabScreen from "@/components/features/friends/components/FriendsTabScreen/FriendsTabScreen";

const renderScreen = (
  props: Partial<Parameters<typeof FriendsTabScreen>[0]> = {},
) =>
  render(
    <FriendsTabScreen
      searching={false}
      query=""
      onQueryChange={() => {}}
      onSearchStart={() => {}}
      onSearchCancel={() => {}}
      onAddFriendClick={() => {}}
      onTabSelect={() => {}}
      {...props}
    />,
  );

it("로고, 검색 입력창, 친구 추가 버튼, 친구 목록 제목을 보여준다", () => {
  renderScreen();

  expect(screen.getByRole("img", { name: "멋토" })).toBeInTheDocument();
  expect(
    screen.getByRole("textbox", { name: "친구 이름 검색" }),
  ).toHaveAttribute("placeholder", "친구 이름 검색");
  expect(
    screen.getByRole("button", { name: "친구 추가하기" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { level: 2, name: "친구 목록" }),
  ).toBeInTheDocument();
});

it("검색 입력창에 포커스하면 onSearchStart가 호출된다 (F-50)", async () => {
  const user = userEvent.setup();
  const onSearchStart = vi.fn();
  renderScreen({ onSearchStart });

  await user.click(screen.getByRole("textbox", { name: "친구 이름 검색" }));

  expect(onSearchStart).toHaveBeenCalledOnce();
});

it("친구 추가하기를 누르면 onAddFriendClick이 호출되고 입력창에 포커스가 간다 (F-51)", async () => {
  const user = userEvent.setup();
  const onAddFriendClick = vi.fn();
  renderScreen({ onAddFriendClick });

  await user.click(screen.getByRole("button", { name: "친구 추가하기" }));

  expect(onAddFriendClick).toHaveBeenCalledOnce();
  expect(screen.getByRole("textbox", { name: "친구 이름 검색" })).toHaveFocus();
});

it("children을 친구 목록 영역 안에 렌더링한다", () => {
  renderScreen({ children: <p>김지운</p> });

  const section = screen.getByRole("region", { name: "친구 목록" });
  expect(within(section).getByText("김지운")).toBeInTheDocument();
});

it("전체보기 버튼을 두지 않는다 (F-52)", () => {
  renderScreen();

  expect(screen.queryByText("전체보기")).not.toBeInTheDocument();
});

const isInert = (element: HTMLElement) => element.closest("[inert]") !== null;

it("검색 모드가 아니면 취소 버튼과 검색 결과는 접근 불가다", () => {
  renderScreen({ searchResults: <p>결과</p> });

  expect(isInert(screen.getByRole("button", { name: "취소" }))).toBe(true);
  expect(isInert(screen.getByText("결과"))).toBe(true);
  expect(isInert(screen.getByRole("button", { name: "친구 추가하기" }))).toBe(
    false,
  );
});

it("검색 모드에서는 취소와 검색 결과를 쓸 수 있고 친구 추가하기와 친구 목록은 접근 불가다", async () => {
  const user = userEvent.setup();
  const onSearchCancel = vi.fn();
  renderScreen({
    searching: true,
    onSearchCancel,
    searchResults: <p>결과</p>,
    children: <p>김지운</p>,
  });

  expect(
    screen.getByRole("textbox", { name: "친구 이름 검색" }),
  ).toHaveAttribute("placeholder", "이름 검색");
  expect(isInert(screen.getByRole("button", { name: "친구 추가하기" }))).toBe(
    true,
  );
  expect(isInert(screen.getByText("김지운"))).toBe(true);
  expect(isInert(screen.getByText("결과"))).toBe(false);

  await user.click(screen.getByRole("button", { name: "취소" }));

  expect(onSearchCancel).toHaveBeenCalledOnce();
});

it("입력이 있으면 지우기 버튼이 입력과 포커스를 초기화한다", async () => {
  const user = userEvent.setup();
  const onQueryChange = vi.fn();
  renderScreen({ searching: true, query: "토마", onQueryChange });

  await user.click(screen.getByRole("button", { name: "이름 검색 지우기" }));

  expect(onQueryChange).toHaveBeenCalledWith("");
  expect(screen.getByRole("textbox", { name: "친구 이름 검색" })).toHaveFocus();
});

it("입력이 없으면 지우기 버튼은 접근 불가다", () => {
  renderScreen();

  expect(
    isInert(screen.getByRole("button", { name: "이름 검색 지우기" })),
  ).toBe(true);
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
