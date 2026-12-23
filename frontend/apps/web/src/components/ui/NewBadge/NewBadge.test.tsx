import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import NewBadge from "./NewBadge";

it("New와 개수를 보여준다", () => {
  render(<NewBadge count={3} />);

  expect(screen.getByText("New")).toBeInTheDocument();
  expect(screen.getByText("3")).toBeInTheDocument();
});
