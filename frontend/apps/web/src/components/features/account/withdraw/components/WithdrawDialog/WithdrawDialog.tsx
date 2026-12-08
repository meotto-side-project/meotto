"use client";

import { type ComponentProps, useEffect, useRef } from "react";

import Modal from "@/components/ui/Modal/Modal";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface WithdrawDialogProps extends ComponentProps<typeof Modal> {
  onEscape?: () => void;
}

const WithdrawDialog = ({ onEscape, ...props }: WithdrawDialogProps) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    const trapFocus = (event: KeyboardEvent) => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      if (!(active instanceof Node) || !dialog.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault();
        last.focus();
        return;
      }
      if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    // 계정관리 시트 등 바깥 다이얼로그의 Escape 처리(document 버블 단계)까지 닫히지 않도록 캡처 단계에서 막는다.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Tab") {
        trapFocus(event);
        return;
      }
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onEscapeRef.current?.();
    };
    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-5">
      <div aria-hidden="true" className="absolute inset-0 bg-black/30" />
      <Modal
        ref={dialogRef}
        tabIndex={-1}
        className="relative outline-none"
        {...props}
      />
    </div>
  );
};

export default WithdrawDialog;
