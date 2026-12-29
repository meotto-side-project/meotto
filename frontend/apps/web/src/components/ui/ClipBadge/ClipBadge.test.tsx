import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import ClipBadge from "./ClipBadge";

it("라벨과 개수를 보여준다", () => {
  render(<ClipBadge label="나의 10월 토마토" count={8} />);

  expect(screen.getByText("나의 10월 토마토")).toBeInTheDocument();
  expect(screen.getByText("8")).toBeInTheDocument();
});

it("개수 0도 보여준다", () => {
  render(<ClipBadge label="나의 10월 토마토" count={0} />);

  expect(screen.getByText("0")).toBeInTheDocument();
});

it("클립 장식은 보조기기에서 숨긴다", () => {
  const { container } = render(<ClipBadge label="나의 1월 토마토" count={1} />);

  expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
});
