"use client";

import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from "react";

import CloseIcon from "@/components/ui/Icon/CloseIcon";
import cn from "@/lib/helpers/cn";

const TITLE = "계정관리";

interface AccountSheetProps extends Omit<
  ComponentProps<"section">,
  "title" | "children"
> {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

const AccountSheet = ({
  open,
  onClose,
  children,
  className,
  ...props
}: AccountSheetProps) => {
  const titleId = useId();
  const sheetRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    sheetRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
      <div
        aria-hidden="true"
        data-testid="account-sheet-backdrop"
        className="absolute inset-0 bg-black/30"
        onClick={onClose}
      />
      <section
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "relative mx-auto flex max-h-full min-h-0 w-full max-w-94.5 flex-col gap-2.5 rounded-lg bg-white p-5 outline-none",
          className,
        )}
        {...props}
      >
        <header className="flex shrink-0 items-center justify-between py-2.5">
          <span aria-hidden="true" className="size-12" />
          <h2
            id={titleId}
            className="p-2.5 text-button-l font-semibold text-gray-700"
          >
            {TITLE}
          </h2>
          <button
            type="button"
            aria-label={`${TITLE} 닫기`}
            onClick={onClose}
            className="flex size-12 items-center justify-center rounded-full bg-white/30 text-gray-900 shadow-modal"
          >
            <CloseIcon />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </section>
    </div>
  );
};

export default AccountSheet;
