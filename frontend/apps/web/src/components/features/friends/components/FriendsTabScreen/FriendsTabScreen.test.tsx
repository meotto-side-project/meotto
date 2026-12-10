import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import FriendsTabScreen from "@/components/features/friends/components/FriendsTabScreen/FriendsTabScreen";

const renderScreen = (
  props: Partial<Parameters<typeof FriendsTabScreen>[0]> = {},
) =>
  render(
    <FriendsTabScreen
      onSearchClick={() => {}}
      onAddFriendClick={() => {}}
      onTabSelect={() => {}}
      {...props}
    />,
  );

it("로고, 검색 입력창, 친구 추가 버튼, 친구 목록 제목을 보여준다", () => {
  renderScreen();

  expect(screen.getByRole("img", { name: "멋토" })).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "친구 이름 검색" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "친구 추가하기" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { level: 2, name: "친구 목록" }),
  ).toBeInTheDocument();
});

it("친구 이름 검색 입력창을 누르면 onSearchClick이 호출된다 (F-50)", async () => {
  const user = userEvent.setup();
  const onSearchClick = vi.fn();
  renderScreen({ onSearchClick });

  await user.click(screen.getByRole("button", { name: "친구 이름 검색" }));

  expect(onSearchClick).toHaveBeenCalledOnce();
});

it("친구 추가하기를 누르면 onAddFriendClick이 호출된다 (F-51)", async () => {
  const user = userEvent.setup();
  const onAddFriendClick = vi.fn();
  renderScreen({ onAddFriendClick });

  await user.click(screen.getByRole("button", { name: "친구 추가하기" }));

  expect(onAddFriendClick).toHaveBeenCalledOnce();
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
