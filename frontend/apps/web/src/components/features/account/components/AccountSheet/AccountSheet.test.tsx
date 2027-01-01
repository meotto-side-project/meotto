import { readFileSync } from "node:fs";
import { join } from "node:path";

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

it("onBack이 없으면 뒤로가기 버튼을 보여주지 않는다", () => {
  render(
    <AccountSheet open onClose={() => {}}>
      <p>섹션</p>
    </AccountSheet>,
  );

  expect(
    screen.queryByRole("button", { name: "뒤로가기" }),
  ).not.toBeInTheDocument();
});

it("title을 주면 그 제목으로 dialog 이름과 닫기 버튼 이름을 붙인다", () => {
  render(
    <AccountSheet open title="서비스 설정" onClose={() => {}}>
      <p>섹션</p>
    </AccountSheet>,
  );

  expect(
    screen.getByRole("dialog", { name: "서비스 설정" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: "서비스 설정" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "서비스 설정 닫기" }),
  ).toBeInTheDocument();
});

describe("onBack을 주면", () => {
  it("왼쪽 뒤로가기 버튼을 보여주고 누르면 onBack만 호출한다", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    const onClose = vi.fn();

    render(
      <AccountSheet open title="프로필 변경" onBack={onBack} onClose={onClose}>
        <p>섹션</p>
      </AccountSheet>,
    );
    await user.click(screen.getByRole("button", { name: "뒤로가기" }));

    expect(onBack).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("닫기 버튼 대신 뒤로가기만 보여준다", () => {
    render(
      <AccountSheet
        open
        title="프로필 변경"
        onBack={() => {}}
        onClose={() => {}}
      >
        <p>섹션</p>
      </AccountSheet>,
    );

    expect(
      screen.getByRole("dialog", { name: "프로필 변경" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "프로필 변경 닫기" }),
    ).not.toBeInTheDocument();
  });

  it("Escape와 딤 영역은 여전히 onClose를 호출한다", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <AccountSheet
        open
        title="프로필 변경"
        onBack={() => {}}
        onClose={onClose}
      >
        <p>섹션</p>
      </AccountSheet>,
    );
    await user.keyboard("{Escape}");
    await user.click(screen.getByTestId("account-sheet-backdrop"));

    expect(onClose).toHaveBeenCalledTimes(2);
  });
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

describe("열림 애니메이션", () => {
  it("시트는 아래에서 올라오고 딤은 페이드인하며 동작 줄이기에서는 꺼진다", () => {
    render(
      <AccountSheet open onClose={() => {}}>
        <p>섹션</p>
      </AccountSheet>,
    );

    expect(screen.getByRole("dialog")).toHaveClass(
      "motion-safe:animate-sheet-up",
    );
    expect(screen.getByTestId("account-sheet-backdrop")).toHaveClass(
      "motion-safe:animate-fade-in",
    );
  });

  it("애니메이션 클래스가 가리키는 변수와 keyframes가 globals.css에 있다", () => {
    const css = readFileSync(
      join(process.cwd(), "src/app/globals.css"),
      "utf8",
    );

    expect(css).toMatch(/--animate-sheet-up:\s*sheet-up\b/);
    expect(css).toMatch(/@keyframes sheet-up\b/);
    expect(css).toMatch(/--animate-fade-in:\s*fade-in\b/);
    expect(css).toMatch(/@keyframes fade-in\b/);
  });
});
