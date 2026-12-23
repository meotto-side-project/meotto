import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import Shelf from "./Shelf";

it("항목마다 토마토를 놓고 이름표를 붙인다", () => {
  render(
    <Shelf
      listLabel="선반"
      items={[
        { id: 1, name: "김지운" },
        { id: 2, name: "이토마" },
      ]}
    />,
  );

  const items = within(screen.getByRole("list", { name: "선반" })).getAllByRole(
    "listitem",
  );
  expect(items).toHaveLength(2);
  expect(items[0]).toHaveTextContent("김지운");
  expect(
    within(items[0]!).getByRole("img", { name: "김지운의 토마토" }),
  ).toBeInTheDocument();
  expect(items[1]).toHaveTextContent("이토마");
});

it("이름이 null이면 이름표를 비워둔다", () => {
  render(<Shelf listLabel="선반" items={[{ id: 1, name: null }]} />);

  const item = screen.getByRole("listitem");
  expect(item).toHaveTextContent("");
  expect(within(item).getByRole("img", { name: "토마토" })).toBeInTheDocument();
});

it("항목이 없으면 목록 없이 빈 선반만 그린다", () => {
  render(<Shelf items={[]} />);

  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});
