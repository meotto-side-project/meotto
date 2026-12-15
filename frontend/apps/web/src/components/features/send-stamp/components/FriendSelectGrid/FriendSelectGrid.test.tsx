import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { type FriendListItem } from "../../../friends/schemas/friends";
import FriendSelectGrid from "./FriendSelectGrid";

const friends: FriendListItem[] = [
  { id: 3, nickname: "이토마", handle: "tomato_lee", profileImageUrl: null },
  {
    id: 2,
    nickname: "김지운",
    handle: null,
    profileImageUrl: "https://images.meotto.test/profile/2.jpg",
  },
];

it("친구마다 이름이 붙은 버튼을 렌더링한다", () => {
  render(
    <FriendSelectGrid friends={friends} selectedId={null} onSelect={vi.fn()} />,
  );

  const list = screen.getByRole("list", { name: "친구 목록" });
  expect(within(list).getAllByRole("button")).toHaveLength(2);
  expect(screen.getByRole("button", { name: "이토마" })).toBeInTheDocument();
  expect(screen.getByText("김지운")).toBeInTheDocument();
});

it("선택된 친구만 aria-pressed가 true다", () => {
  render(
    <FriendSelectGrid friends={friends} selectedId={2} onSelect={vi.fn()} />,
  );

  expect(screen.getByRole("button", { name: "김지운" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(screen.getByRole("button", { name: "이토마" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

it("선택된 친구에만 체크 표시가 있다", () => {
  render(
    <FriendSelectGrid friends={friends} selectedId={2} onSelect={vi.fn()} />,
  );

  const checks = screen.getAllByTestId("friend-selected-check");
  expect(checks).toHaveLength(1);
  expect(screen.getByRole("button", { name: "김지운" })).toContainElement(
    checks[0],
  );
});

it("선택이 없으면 체크 표시가 없다", () => {
  render(
    <FriendSelectGrid friends={friends} selectedId={null} onSelect={vi.fn()} />,
  );

  expect(screen.queryByTestId("friend-selected-check")).not.toBeInTheDocument();
});

it("누르면 해당 친구 id로 onSelect가 호출된다", async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn();

  render(
    <FriendSelectGrid
      friends={friends}
      selectedId={null}
      onSelect={onSelect}
    />,
  );
  await user.click(screen.getByRole("button", { name: "이토마" }));

  expect(onSelect).toHaveBeenCalledExactlyOnceWith(3);
});
