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

test("키워드가 없으면 칩 목록을 그리지 않고, 메시지가 없으면 빈 줄만 남긴다", () => {
  render(<LetterCard {...baseProps} keywords={[]} message={null} />);

  expect(screen.queryByRole("list")).not.toBeInTheDocument();
  expect(
    screen.queryByText("늘 먼저 하는 모습이 멋있어"),
  ).not.toBeInTheDocument();
  expect(screen.getByTestId("letter-lines")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
});

test("메시지가 있으면 빈 줄 영역 대신 메시지에 줄을 그린다", () => {
  render(<LetterCard {...baseProps} />);

  expect(screen.queryByTestId("letter-lines")).not.toBeInTheDocument();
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
