import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { STAMP_KEYWORDS } from "../../constants/compose";
import { SEND_STAMP_MESSAGES } from "../../constants/messages";
import KeywordPicker from "./KeywordPicker";

it("모든 키워드를 칩으로 렌더링하고 선택 상태를 표시한다", () => {
  render(
    <KeywordPicker
      selected={["다정해요"]}
      disabled={false}
      onToggle={vi.fn()}
    />,
  );
  expect(
    screen.getByRole("group", { name: SEND_STAMP_MESSAGES.keywordGroupLabel }),
  ).toBeInTheDocument();
  expect(screen.getAllByRole("button")).toHaveLength(STAMP_KEYWORDS.length);
  expect(screen.getByRole("button", { name: "다정해요" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(screen.getByRole("button", { name: "귀여워요" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

it("칩을 누르면 해당 키워드로 onToggle을 호출한다", async () => {
  const onToggle = vi.fn();
  render(<KeywordPicker selected={[]} disabled={false} onToggle={onToggle} />);
  await userEvent.click(screen.getByRole("button", { name: "믿음직해요" }));
  expect(onToggle).toHaveBeenCalledWith("믿음직해요");
});

it("disabled면 칩을 누를 수 없다", async () => {
  const onToggle = vi.fn();
  render(<KeywordPicker selected={[]} disabled onToggle={onToggle} />);
  const chip = screen.getByRole("button", { name: "믿음직해요" });
  expect(chip).toBeDisabled();
  await userEvent.click(chip);
  expect(onToggle).not.toHaveBeenCalled();
});
