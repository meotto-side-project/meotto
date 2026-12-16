import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import KeywordChip from "./KeywordChip";

it("선택 여부를 aria-pressed로 알린다", () => {
  const { rerender } = render(
    <KeywordChip label="다정해요" selected={false} onToggle={vi.fn()} />,
  );
  expect(screen.getByRole("button", { name: "다정해요" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );

  rerender(<KeywordChip label="다정해요" selected onToggle={vi.fn()} />);
  expect(screen.getByRole("button", { name: "다정해요" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

it("누르면 onToggle이 호출된다", async () => {
  const user = userEvent.setup();
  const onToggle = vi.fn();
  render(<KeywordChip label="다정해요" selected={false} onToggle={onToggle} />);

  await user.click(screen.getByRole("button", { name: "다정해요" }));

  expect(onToggle).toHaveBeenCalledOnce();
});

it("form 안에서 제출을 일으키지 않는다", () => {
  render(<KeywordChip label="다정해요" selected={false} onToggle={vi.fn()} />);

  expect(screen.getByRole("button", { name: "다정해요" })).toHaveAttribute(
    "type",
    "button",
  );
});
