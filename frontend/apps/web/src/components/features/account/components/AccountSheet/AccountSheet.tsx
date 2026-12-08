"use client";

import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from "react";

import ChevronLeftIcon from "@/components/ui/Icon/ChevronLeftIcon";
import CloseIcon from "@/components/ui/Icon/CloseIcon";
import IconButton from "@/components/ui/IconButton/IconButton";
import cn from "@/lib/helpers/cn";

const DEFAULT_TITLE = "계정관리";

interface AccountSheetProps extends Omit<
  ComponentProps<"section">,
  "title" | "children"
> {
  open: boolean;
  onClose: () => void;
  title?: string;
  onBack?: () => void;
  children: ReactNode;
}

const AccountSheet = ({
  open,
  onClose,
  title = DEFAULT_TITLE,
  onBack,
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
          {onBack ? (
            <div className="flex size-12 items-center justify-center">
              <IconButton label="뒤로가기" onClick={onBack}>
                <ChevronLeftIcon />
              </IconButton>
            </div>
          ) : (
            <span aria-hidden="true" className="size-12" />
          )}
          <h2
            id={titleId}
            className="p-2.5 text-button-l font-semibold text-gray-700"
          >
            {title}
          </h2>
          {/* Figma 11/02 하위 시트(프로필 변경)에는 닫기 버튼이 없고 뒤로가기만 있다. */}
          {onBack ? (
            <span aria-hidden="true" className="size-12" />
          ) : (
            <button
              type="button"
              aria-label={`${title} 닫기`}
              onClick={onClose}
              className="flex size-12 items-center justify-center rounded-full bg-white/30 text-gray-900 shadow-modal"
            >
              <CloseIcon />
            </button>
          )}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </section>
    </div>
  );
};

export default AccountSheet;
