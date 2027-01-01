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
  headerClassName?: string;
  action?: ReactNode;
}

const BottomSheet = ({
  open,
  onClose,
  title,
  children,
  header,
  headerClassName = "pb-7.5",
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
      {/* Figma 11/02 시트 높이 627px, 화면 높이 874px */}
      <section
        {...props}
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "relative mx-auto flex h-[72dvh] max-h-full min-h-0 w-full max-w-94.5 flex-col rounded-lg bg-white outline-none",
          className,
        )}
      >
        <h2
          id={titleId}
          className="shrink-0 px-6 pt-5 pb-3.5 text-center text-button-l font-semibold text-gray-700"
        >
          {title}
        </h2>
        {header && (
          <div className={cn("shrink-0 px-6", headerClassName)}>{header}</div>
        )}
        <div className="mb-12.5 min-h-0 flex-1 overflow-y-auto px-6 pb-17 [scrollbar-width:thin] [scrollbar-color:var(--color-gray-200)_transparent]">
          {children}
        </div>
        <div className="absolute inset-x-3.75 bottom-7.5 flex justify-center">
          {action ?? (
            <IconButton
              label={CLOSE_LABEL}
              variant="float"
              className="mb-1.5"
              onClick={onClose}
            >
              <CloseIcon />
            </IconButton>
          )}
        </div>
      </section>
    </div>
  );
};

export default BottomSheet;
