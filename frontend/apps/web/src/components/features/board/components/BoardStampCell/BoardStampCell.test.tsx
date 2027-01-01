import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import BoardStampCell from "./BoardStampCell";

const stamp = (read: boolean) => ({
  id: 1,
  senderNickname: null,
  read,
  createdAt: "2026-09-01T00:00:00",
});

const renderCell = (props: Parameters<typeof BoardStampCell>[0]) =>
  render(
    <ul>
      <BoardStampCell {...props} />
    </ul>,
  );

it("안 읽은 도장은 파란 도장이다 (F-30)", () => {
  const { container } = renderCell({ stamp: stamp(false) });

  expect(screen.getByText("읽지 않은 도장")).toBeInTheDocument();
  expect(container.querySelector("img")?.getAttribute("src")).toContain(
    "stamp-blue",
  );
});

it("읽은 도장은 빨간 도장이다 (F-30)", () => {
  const { container } = renderCell({ stamp: stamp(true) });

  expect(screen.getByText("읽은 도장")).toBeInTheDocument();
  expect(container.querySelector("img")?.getAttribute("src")).toContain(
    "stamp-red",
  );
});

it("도장이 없으면 빈 도장이다 (F-30)", () => {
  const { container } = renderCell({});

  expect(screen.getByRole("listitem", { hidden: true })).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  expect(screen.queryByText("빈 칸")).not.toBeInTheDocument();
  expect(container.querySelector("img")?.getAttribute("src")).toContain(
    "stamp-empty",
  );
});

it("onStampSelect가 있으면 버튼이고 누르면 도장 id로 호출한다 (F-34)", async () => {
  const onStampSelect = vi.fn<(id: number) => void>();
  renderCell({ stamp: stamp(true), onStampSelect });

  const button = screen.getByRole("button", { name: "읽은 도장" });
  expect(button).toHaveAttribute("aria-pressed", "false");

  await userEvent.click(button);
  button.focus();
  await userEvent.keyboard("{Enter}");

  expect(onStampSelect).toHaveBeenCalledTimes(2);
  expect(onStampSelect).toHaveBeenCalledWith(1);
});

it("선택된 도장은 aria-pressed이고 흐린 도장은 data-dimmed다 (F-34)", () => {
  renderCell({ stamp: stamp(true), selected: true, onStampSelect: vi.fn() });

  const button = screen.getByRole("button", { name: "읽은 도장" });
  expect(button).toHaveAttribute("aria-pressed", "true");
  expect(button).toHaveAttribute("data-dimmed", "false");
});

it("빈 칸은 onStampSelect가 있어도 버튼이 아니다 (F-34)", () => {
  renderCell({ onStampSelect: vi.fn() });

  expect(
    screen.queryByRole("button", { hidden: true }),
  ).not.toBeInTheDocument();
});
