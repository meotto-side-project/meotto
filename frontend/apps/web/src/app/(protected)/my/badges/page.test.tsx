import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { BADGE_MESSAGES } from "@/components/features/board/constants/messages";
import { BOARD_ROUTES } from "@/components/features/board/constants/routes";
import { setBadgesMockScenario } from "@/mocks/handlers/badges";

import BadgesPage from "./page";

const { back, replace } = vi.hoisted(() => ({
  back: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back, replace }),
}));

beforeEach(() => setBadgesMockScenario("partial"));

afterEach(() => {
  vi.restoreAllMocks();
  back.mockClear();
  replace.mockClear();
});

const renderPage = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <BadgesPage />
    </QueryClientProvider>,
  );
};

it("이전 이력이 있으면 뒤로가기는 이전 화면으로 돌아간다", async () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(2);
  const user = userEvent.setup();
  renderPage();

  await user.click(screen.getByRole("button", { name: BADGE_MESSAGES.back }));

  expect(back).toHaveBeenCalledTimes(1);
  expect(replace).not.toHaveBeenCalled();
});

it("이전 이력이 없으면 뒤로가기는 칭찬판으로 이동한다", async () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(1);
  const user = userEvent.setup();
  renderPage();

  await user.click(screen.getByRole("button", { name: BADGE_MESSAGES.back }));

  expect(replace).toHaveBeenCalledWith(BOARD_ROUTES.home);
  expect(back).not.toHaveBeenCalled();
});
