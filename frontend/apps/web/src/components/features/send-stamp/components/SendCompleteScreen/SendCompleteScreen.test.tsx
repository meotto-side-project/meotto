import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { SENT_STAMP_STORAGE_KEY } from "../../constants/storage";
import { saveSentStamp } from "../../utils/sentStampStorage";
import SendCompleteScreen from "./SendCompleteScreen";

const replace = vi.fn<(path: string) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn(), replace }),
}));

const GUEST_HOME = "/send/token-1/done";

const seed = () =>
  saveSentStamp({
    id: 12,
    createdAt: "2026-09-20T10:00:00",
    receiverNickname: "이토마",
    keywords: ["재미있어요", "다정해요"],
    message: "늘 먼저 하는 모습이 멋있어",
  });

beforeEach(() => {
  replace.mockClear();
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("저장된 도장의 날짜, To 받는 사람, 키워드, 메시지를 보여준다", () => {
  seed();
  render(<SendCompleteScreen stampId="12" homePath="/" />);

  expect(
    screen.getByRole("heading", { name: "토마토를 전달했어요!" }),
  ).toBeInTheDocument();
  expect(screen.getByText("2026. 09. 20")).toBeInTheDocument();
  expect(screen.getByText("To")).toBeInTheDocument();
  expect(screen.getByText("이토마")).toBeInTheDocument();
  expect(
    screen.getAllByRole("listitem").map((item) => item.textContent),
  ).toEqual(["재미있어요", "다정해요"]);
  expect(screen.getByText("늘 먼저 하는 모습이 멋있어")).toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});

it("저장된 값이 없으면 홈으로 replace한다", async () => {
  render(<SendCompleteScreen stampId="12" homePath="/" />);

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(screen.queryByRole("heading")).not.toBeInTheDocument();
});

it("id 형식이 올바르지 않으면 홈으로 replace한다", async () => {
  seed();
  render(<SendCompleteScreen stampId="abc" homePath="/" />);

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
});

it("저장값이 검증에 실패하면 홈으로 replace한다", async () => {
  window.sessionStorage.setItem(
    SENT_STAMP_STORAGE_KEY(12),
    JSON.stringify({ id: 12 }),
  );
  render(<SendCompleteScreen stampId="12" homePath="/" />);

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
});

it("확인을 누르면 저장값을 지우고 homePath로 replace한다", async () => {
  const user = userEvent.setup();
  seed();
  render(<SendCompleteScreen stampId="12" homePath={GUEST_HOME} />);

  await user.click(screen.getByRole("button", { name: "확인" }));

  expect(window.sessionStorage.getItem(SENT_STAMP_STORAGE_KEY(12))).toBeNull();
  expect(replace).toHaveBeenCalledWith(GUEST_HOME);
  expect(replace).toHaveBeenCalledTimes(1);
});

it("뒤로가기를 하면 이전 화면 대신 저장값을 지우고 홈으로 replace한다", () => {
  const pushState = vi.spyOn(window.history, "pushState");
  seed();
  render(<SendCompleteScreen stampId="12" homePath="/" />);

  expect(pushState).toHaveBeenCalledTimes(1);

  act(() => {
    window.dispatchEvent(new PopStateEvent("popstate"));
  });

  expect(window.sessionStorage.getItem(SENT_STAMP_STORAGE_KEY(12))).toBeNull();
  expect(replace).toHaveBeenCalledWith("/");
});

it("화면을 떠나면 뒤로가기 처리를 해제한다", () => {
  seed();
  const { unmount } = render(<SendCompleteScreen stampId="12" homePath="/" />);
  unmount();

  window.dispatchEvent(new PopStateEvent("popstate"));

  expect(replace).not.toHaveBeenCalled();
});

it("확인 뒤 숨겨졌던 화면이 다시 보이면 남은 카드 대신 홈으로 replace한다", async () => {
  seed();
  const user = userEvent.setup();
  const { rerender } = render(
    <Activity mode="visible">
      <SendCompleteScreen stampId="12" homePath={GUEST_HOME} />
    </Activity>,
  );

  await user.click(screen.getByRole("button", { name: "확인" }));
  expect(replace).toHaveBeenCalledTimes(1);
  rerender(
    <Activity mode="hidden">
      <SendCompleteScreen stampId="12" homePath={GUEST_HOME} />
    </Activity>,
  );
  rerender(
    <Activity mode="visible">
      <SendCompleteScreen stampId="12" homePath={GUEST_HOME} />
    </Activity>,
  );

  await waitFor(() => expect(replace).toHaveBeenCalledTimes(2));
  expect(replace).toHaveBeenLastCalledWith(GUEST_HOME);
});
