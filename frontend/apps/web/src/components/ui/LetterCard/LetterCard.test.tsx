import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

import LetterCard from "@/components/ui/LetterCard/LetterCard";

const baseProps = {
  createdAt: "2026-09-20T23:59:59",
  label: "To",
  name: "지미니",
  keywords: ["재미있어요", "다정해요"],
  message: "늘 먼저 하는 모습이 멋있어",
};

test("날짜, 라벨, 이름, 키워드 칩, 메시지를 보여준다", () => {
  render(<LetterCard {...baseProps} />);

  expect(screen.getByText("2026. 09. 20")).toBeInTheDocument();
  expect(screen.getByText("To")).toBeInTheDocument();
  expect(screen.getByText("지미니")).toBeInTheDocument();
  const chips = screen.getAllByRole("listitem").map((item) => item.textContent);
  expect(chips).toEqual(["재미있어요", "다정해요"]);
  expect(screen.getByText("늘 먼저 하는 모습이 멋있어")).toBeInTheDocument();
});

test("키워드가 없으면 칩 목록을, 메시지가 없으면 메시지 영역을 그리지 않는다", () => {
  render(<LetterCard {...baseProps} keywords={[]} message={null} />);

  expect(screen.queryByRole("list")).not.toBeInTheDocument();
  expect(
    screen.queryByText("늘 먼저 하는 모습이 멋있어"),
  ).not.toBeInTheDocument();
});

test("onNameClick이 없으면 이름은 버튼이 아니다", () => {
  render(<LetterCard {...baseProps} />);

  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("onNameClick이 있으면 이름을 눌러 호출한다", async () => {
  const onNameClick = vi.fn();
  render(<LetterCard {...baseProps} label="From" onNameClick={onNameClick} />);

  await userEvent.click(screen.getByRole("button", { name: /From\s*지미니/ }));

  expect(onNameClick).toHaveBeenCalledTimes(1);
});
