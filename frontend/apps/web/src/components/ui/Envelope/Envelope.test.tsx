import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import Envelope from "./Envelope";

it("누르면 onClick이 호출된다", async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  render(<Envelope aria-label="새 편지 열기" onClick={onClick} />);

  await user.click(screen.getByRole("button", { name: "새 편지 열기" }));

  expect(onClick).toHaveBeenCalledOnce();
});

it("badge를 봉투 위에 보여준다", () => {
  render(<Envelope aria-label="새 편지 열기" badge={<span>New 3</span>} />);

  expect(screen.getByText("New 3")).toBeInTheDocument();
});
