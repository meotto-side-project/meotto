import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AccountSheet from "@/components/features/account/components/AccountSheet/AccountSheet";

it("열리면 계정관리 제목으로 이름 붙은 모달 dialog를 렌더링한다", () => {
  render(
    <AccountSheet open onClose={() => {}}>
      <p>섹션</p>
    </AccountSheet>,
  );

  const dialog = screen.getByRole("dialog", { name: "계정관리" });
  expect(dialog).toHaveAttribute("aria-modal", "true");
  expect(screen.getByRole("heading", { name: "계정관리" })).toBeInTheDocument();
});

it("open이 false면 렌더링하지 않는다", () => {
  render(
    <AccountSheet open={false} onClose={() => {}}>
      <p>섹션</p>
    </AccountSheet>,
  );

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.queryByText("섹션")).not.toBeInTheDocument();
});

it("children을 시트 안에 렌더링한다", () => {
  render(
    <AccountSheet open onClose={() => {}}>
      <button type="button">로그아웃</button>
    </AccountSheet>,
  );

  expect(screen.getByRole("dialog")).toContainElement(
    screen.getByRole("button", { name: "로그아웃" }),
  );
});

it("X 버튼을 누르면 onClose가 호출된다", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();

  render(
    <AccountSheet open onClose={onClose}>
      <p>섹션</p>
    </AccountSheet>,
  );
  await user.click(screen.getByRole("button", { name: "계정관리 닫기" }));

  expect(onClose).toHaveBeenCalledOnce();
});

it("Escape를 누르면 onClose가 호출된다", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();

  render(
    <AccountSheet open onClose={onClose}>
      <p>섹션</p>
    </AccountSheet>,
  );
  await user.keyboard("{Escape}");

  expect(onClose).toHaveBeenCalledOnce();
});

it("딤 영역을 누르면 onClose가 호출된다", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();

  render(
    <AccountSheet open onClose={onClose}>
      <p>섹션</p>
    </AccountSheet>,
  );
  await user.click(screen.getByTestId("account-sheet-backdrop"));

  expect(onClose).toHaveBeenCalledOnce();
});

it("시트 안을 누르면 onClose가 호출되지 않는다", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();

  render(
    <AccountSheet open onClose={onClose}>
      <p>섹션</p>
    </AccountSheet>,
  );
  await user.click(screen.getByText("섹션"));

  expect(onClose).not.toHaveBeenCalled();
});

it("닫히면 열기 전 포커스로 돌아간다", () => {
  const { rerender } = render(
    <>
      <button type="button">열기</button>
      <AccountSheet open={false} onClose={() => {}}>
        <p>섹션</p>
      </AccountSheet>
    </>,
  );
  const trigger = screen.getByRole("button", { name: "열기" });
  trigger.focus();

  rerender(
    <>
      <button type="button">열기</button>
      <AccountSheet open onClose={() => {}}>
        <p>섹션</p>
      </AccountSheet>
    </>,
  );
  expect(screen.getByRole("dialog")).toHaveFocus();

  rerender(
    <>
      <button type="button">열기</button>
      <AccountSheet open={false} onClose={() => {}}>
        <p>섹션</p>
      </AccountSheet>
    </>,
  );
  expect(trigger).toHaveFocus();
});

it("Tab 포커스가 시트 밖으로 나가지 않는다", async () => {
  const user = userEvent.setup();
  render(
    <>
      <button type="button">뒤 화면</button>
      <AccountSheet open onClose={() => {}}>
        <button type="button">로그아웃</button>
      </AccountSheet>
    </>,
  );
  const close = screen.getByRole("button", { name: "계정관리 닫기" });
  const logout = screen.getByRole("button", { name: "로그아웃" });

  await user.tab();
  expect(close).toHaveFocus();
  await user.tab();
  expect(logout).toHaveFocus();
  await user.tab();
  expect(close).toHaveFocus();
  await user.tab({ shift: true });
  expect(logout).toHaveFocus();
});

describe("배경 스크롤 잠금", () => {
  beforeEach(() => {
    document.body.style.overflow = "auto";
  });

  afterEach(() => {
    document.body.style.overflow = "";
  });

  it("열리면 body 스크롤을 막는다", () => {
    render(
      <AccountSheet open onClose={() => {}}>
        <p>섹션</p>
      </AccountSheet>,
    );

    expect(document.body.style.overflow).toBe("hidden");
  });

  it("닫히면 원래 overflow 값으로 되돌린다", () => {
    const { rerender } = render(
      <AccountSheet open onClose={() => {}}>
        <p>섹션</p>
      </AccountSheet>,
    );

    rerender(
      <AccountSheet open={false} onClose={() => {}}>
        <p>섹션</p>
      </AccountSheet>,
    );

    expect(document.body.style.overflow).toBe("auto");
  });

  it("열린 채로 언마운트돼도 원래 overflow 값으로 되돌린다", () => {
    const { unmount } = render(
      <AccountSheet open onClose={() => {}}>
        <p>섹션</p>
      </AccountSheet>,
    );

    unmount();

    expect(document.body.style.overflow).toBe("auto");
  });
});
