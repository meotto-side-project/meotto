import { expect, test, vi } from "vitest";

import FriendProfilePage from "./page";

const { notFound } = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error("NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({ notFound }));

const render = (memberId: string) =>
  FriendProfilePage({ params: Promise.resolve({ memberId }) });

test("양의 정수면 해당 회원의 프로필 화면을 돌려준다", async () => {
  const element = await render("42");

  expect(element.props).toEqual({ memberId: 42 });
});

test.each([
  ["숫자가 아닌 값", "abc"],
  ["0", "0"],
  ["음수", "-1"],
  ["소수", "1.5"],
  ["지수 표기", "1e3"],
  ["안전한 정수 범위를 넘는 값", "9007199254740993"],
])("%s이면 404 처리한다", async (_label, memberId) => {
  await expect(render(memberId)).rejects.toThrow("NOT_FOUND");
});
