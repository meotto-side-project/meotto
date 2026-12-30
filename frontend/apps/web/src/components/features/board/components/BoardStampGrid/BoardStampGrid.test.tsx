import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import BoardStampGrid from "./BoardStampGrid";

const stamps = [
  { id: 1, senderNickname: null, read: true, createdAt: "2026-09-01T00:00:00" },
  {
    id: 2,
    senderNickname: "김지운",
    read: false,
    createdAt: "2026-09-02T00:00:00",
  },
];

it("항상 20칸이고 받은 도장 순서대로 채운 뒤 빈 도장으로 남긴다 (F-30)", () => {
  render(<BoardStampGrid stamps={stamps} label="토마토 상자 1번째 판" />);

  const grid = screen.getByRole("list", { name: "토마토 상자 1번째 판" });
  const items = within(grid).getAllByRole("listitem", { hidden: true });
  expect(items).toHaveLength(20);
  expect(items[0]).toHaveTextContent("읽은 도장");
  expect(items[1]).toHaveTextContent("읽지 않은 도장");
  expect(items[2]).toHaveAttribute("aria-hidden", "true");
  expect(items[19]).toHaveAttribute("aria-hidden", "true");
  expect(within(grid).getAllByRole("listitem")).toHaveLength(2);
});
