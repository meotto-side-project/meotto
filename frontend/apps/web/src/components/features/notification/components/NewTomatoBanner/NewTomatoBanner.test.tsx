import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readDismissedLetterId } from "../../utils/newTomatoBannerStorage";
import NewTomatoBanner from "./NewTomatoBanner";

const MESSAGE = "띵동! 지운님에게 새 토마토가 도착했어요";

const banner = (unreadLetterIds: readonly number[], memberId = 1) => (
  <NewTomatoBanner
    memberId={memberId}
    nickname="지운"
    unreadLetterIds={unreadLetterIds}
  />
);

const close = async () => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "닫기" }));
};

const expectVisible = () =>
  expect(screen.getByRole("status")).toHaveTextContent(MESSAGE);

const expectHidden = () => {
  expect(screen.queryByText(MESSAGE)).not.toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
};

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("노출", () => {
  it("안 읽은 토마토가 없으면 보이지 않는다", () => {
    render(banner([]));

    expectHidden();
  });

  it("안 읽은 토마토가 있으면 내 닉네임이 든 문구와 닫기 버튼이 보인다", () => {
    render(banner([1]));

    expectVisible();
    expect(screen.getByRole("button", { name: "닫기" })).toBeInTheDocument();
  });

  it("닫기 말고는 누를 수 있는 요소가 없다", () => {
    render(banner([1]));

    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("모두 읽어 목록이 비면 사라진다", () => {
    const { rerender } = render(banner([1, 2]));
    expectVisible();

    rerender(banner([]));

    expectHidden();
  });
});

describe("닫기", () => {
  it("닫으면 사라지고 목록 순서와 관계없이 가장 큰 id를 저장한다", async () => {
    render(banner([2, 10, 9]));

    await close();

    expectHidden();
    expect(readDismissedLetterId(1)).toBe(10);
  });

  it("닫은 뒤 다시 마운트해도 보이지 않는다", async () => {
    const { unmount } = render(banner([1, 2, 3]));
    await close();
    unmount();

    render(banner([1, 2, 3]));

    expectHidden();
  });

  it("저장이 예외를 던져도 닫힌다", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    render(banner([1]));

    await close();

    expectHidden();
  });

  it("다른 회원의 배너에는 영향을 주지 않는다", async () => {
    const { unmount } = render(banner([1, 2, 3], 1));
    await close();
    unmount();

    render(banner([1, 2, 3], 2));

    expectVisible();
  });
});

describe("닫은 뒤 다시 노출", () => {
  it("보고 있는 중에 더 큰 id가 오면 다시 보인다", async () => {
    const { rerender } = render(banner([1, 2, 3]));
    await close();

    rerender(banner([1, 2, 3, 4]));

    expectVisible();
  });

  it("다시 마운트했을 때 더 큰 id가 있으면 보인다", async () => {
    const { unmount } = render(banner([1, 2, 3]));
    await close();
    unmount();

    render(banner([1, 2, 3, 4]));

    expectVisible();
  });

  it("일부만 읽으면 계속 숨기고, 새 토마토가 와서 닫을 때와 개수가 같아져도 보인다", async () => {
    const { rerender } = render(banner([1, 2, 3]));
    await close();

    rerender(banner([2, 3]));
    expectHidden();

    rerender(banner([2, 3, 4]));
    expectVisible();
  });

  it("닫을 때의 최댓값보다 작은 id만 남으면 보이지 않는다", async () => {
    const { unmount } = render(banner([1, 2, 3]));
    await close();
    unmount();

    render(banner([1, 2]));

    expectHidden();
  });

  it("다시 보인 배너를 닫으면 새 최댓값으로 저장한다", async () => {
    const { rerender } = render(banner([3]));
    await close();
    rerender(banner([3, 4]));

    await close();

    expectHidden();
    expect(readDismissedLetterId(1)).toBe(4);
  });
});
