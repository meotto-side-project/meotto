"use client";

import { type ComponentProps, type ReactNode, useId, useRef } from "react";

import CloseIcon from "@/components/ui/Icon/CloseIcon";
import IconButton from "@/components/ui/IconButton/IconButton";
import cn from "@/lib/helpers/cn";
import { useModalBehavior } from "@/lib/hooks/useModalBehavior";

const CLOSE_LABEL = "닫기";

interface BottomSheetProps extends Omit<
  ComponentProps<"section">,
  "title" | "children"
> {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  header?: ReactNode;
  action?: ReactNode;
}

const BottomSheet = ({
  open,
  onClose,
  title,
  children,
  header,
  action,
  className,
  ...props
}: BottomSheetProps) => {
  const titleId = useId();
  const sheetRef = useRef<HTMLElement>(null);

  useModalBehavior(sheetRef, { enabled: open, onEscape: onClose });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
      <div
        aria-hidden="true"
        data-testid="bottom-sheet-backdrop"
        className="absolute inset-0 bg-black/30"
        onClick={onClose}
      />
      <section
        {...props}
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "relative mx-auto flex h-[73dvh] max-h-full min-h-0 w-full max-w-94.5 flex-col rounded-lg bg-white outline-none",
          className,
        )}
      >
        <h2
          id={titleId}
          className="shrink-0 px-5 pt-5 pb-2.5 text-center text-button-l font-semibold text-gray-700"
        >
          {title}
        </h2>
        {header && <div className="shrink-0 px-5 pt-2.5 pb-7.5">{header}</div>}
        <div
          className={cn(
            "mb-12.5 min-h-0 flex-1 overflow-y-auto px-5 pb-17 [scrollbar-width:thin] [scrollbar-color:var(--color-gray-200)_transparent]",
            header ? "pt-0" : "pt-2.5",
          )}
        >
          {children}
        </div>
        <div className="absolute inset-x-5 bottom-5 flex justify-center">
          {action ?? (
            <IconButton label={CLOSE_LABEL} variant="float" onClick={onClose}>
              <CloseIcon />
            </IconButton>
          )}
        </div>
      </section>
    </div>
  );
};

export default BottomSheet;
