import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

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
