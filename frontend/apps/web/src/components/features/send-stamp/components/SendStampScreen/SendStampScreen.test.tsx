import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { resetFriendsMockState } from "@/mocks/handlers/friends";

import SendStampScreen from "./SendStampScreen";

const push = vi.fn<(path: string) => void>();
const back = vi.fn<() => void>();
const replace = vi.fn<(path: string) => void>();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, back, replace }),
}));

const renderScreen = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <SendStampScreen />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  push.mockClear();
  back.mockClear();
  replace.mockClear();
  resetFriendsMockState();
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("친구 선택 시트를 열린 상태로 보여준다", async () => {
  renderScreen();

  expect(screen.getByRole("dialog", { name: "친구" })).toBeInTheDocument();
  expect(
    await screen.findByRole("button", { name: "이토마" }),
  ).toBeInTheDocument();
});

it("이력이 있으면 닫기 시 이전 화면으로 돌아간다", async () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(2);
  const user = userEvent.setup();
  renderScreen();

  await user.click(screen.getByRole("button", { name: "닫기" }));

  expect(back).toHaveBeenCalledTimes(1);
  expect(replace).not.toHaveBeenCalled();
});

it("이력이 없으면 닫기 시 홈으로 이동한다", async () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(1);
  const user = userEvent.setup();
  renderScreen();

  await user.click(screen.getByRole("button", { name: "닫기" }));

  expect(replace).toHaveBeenCalledWith("/");
  expect(back).not.toHaveBeenCalled();
});
