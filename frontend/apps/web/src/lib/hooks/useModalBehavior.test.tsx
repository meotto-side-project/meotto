import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useModalBehavior } from "./useModalBehavior";

const TestModal = ({
  name,
  open = true,
  onEscape,
  children,
}: {
  name: string;
  open?: boolean;
  onEscape?: () => void;
  children?: ReactNode;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  useModalBehavior(ref, { enabled: open, onEscape });

  if (!open) return null;
  return (
    <div ref={ref} role="dialog" aria-label={name} tabIndex={-1}>
      {children}
    </div>
  );
};

describe("useModalBehavior", () => {
  beforeEach(() => {
    document.body.style.overflow = "auto";
  });

  afterEach(() => {
    document.body.style.overflow = "";
  });

  it("열리면 모달로 포커스를 옮기고 닫히면 이전 포커스로 되돌린다", () => {
    const { rerender } = render(
      <>
        <button type="button">열기</button>
        <TestModal name="모달" open={false} />
      </>,
    );
    const trigger = screen.getByRole("button", { name: "열기" });
    trigger.focus();

    rerender(
      <>
        <button type="button">열기</button>
        <TestModal name="모달" />
      </>,
    );
    expect(screen.getByRole("dialog", { name: "모달" })).toHaveFocus();

    rerender(
      <>
        <button type="button">열기</button>
        <TestModal name="모달" open={false} />
      </>,
    );
    expect(trigger).toHaveFocus();
  });

  it("Tab과 Shift+Tab 포커스가 모달 안에서만 돈다", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">바깥</button>
        <TestModal name="모달">
          <button type="button">첫째</button>
          <button type="button">둘째</button>
        </TestModal>
      </>,
    );
    const first = screen.getByRole("button", { name: "첫째" });
    const second = screen.getByRole("button", { name: "둘째" });

    await user.tab();
    expect(first).toHaveFocus();
    await user.tab();
    expect(second).toHaveFocus();
    await user.tab();
    expect(first).toHaveFocus();
    await user.tab({ shift: true });
    expect(second).toHaveFocus();
  });

  it("겹쳐 열리면 Escape는 맨 위 모달만 처리하고 바깥 리스너로 퍼지지 않는다", async () => {
    const user = userEvent.setup();
    const outerEscape = vi.fn();
    const innerEscape = vi.fn();
    const documentEscape = vi.fn();
    const handleDocumentKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") documentEscape();
    };
    document.addEventListener("keydown", handleDocumentKeyDown);
    const { rerender } = render(
      <TestModal name="시트" onEscape={outerEscape} />,
    );

    rerender(
      <TestModal name="시트" onEscape={outerEscape}>
        <TestModal name="팝업" onEscape={innerEscape} />
      </TestModal>,
    );
    await user.keyboard("{Escape}");

    expect(innerEscape).toHaveBeenCalledOnce();
    expect(outerEscape).not.toHaveBeenCalled();
    expect(documentEscape).not.toHaveBeenCalled();
    document.removeEventListener("keydown", handleDocumentKeyDown);
  });

  it("겹친 모달 중 위 모달이 닫히면 Tab 가두기가 아래 모달로 돌아간다", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <TestModal name="시트">
        <button type="button">시트 버튼</button>
      </TestModal>,
    );
    rerender(
      <TestModal name="시트">
        <button type="button">시트 버튼</button>
        <TestModal name="팝업">
          <button type="button">팝업 버튼</button>
        </TestModal>
      </TestModal>,
    );

    rerender(
      <TestModal name="시트">
        <button type="button">시트 버튼</button>
      </TestModal>,
    );
    await user.tab();

    expect(screen.getByRole("button", { name: "시트 버튼" })).toHaveFocus();
  });

  it("겹친 모달이 한꺼번에 닫혀도 body overflow를 원래 값으로 되돌린다", () => {
    const { rerender, unmount } = render(<TestModal name="시트" />);
    rerender(
      <TestModal name="시트">
        <TestModal name="팝업" />
      </TestModal>,
    );
    expect(document.body.style.overflow).toBe("hidden");

    unmount();

    expect(document.body.style.overflow).toBe("auto");
  });
});
