"use client";

import Image from "next/image";
import {
  type ComponentProps,
  type KeyboardEvent,
  type TouchEvent,
  useId,
  useRef,
  useState,
} from "react";

import Button from "@/components/ui/Button/Button";
import CloseIcon from "@/components/ui/Icon/CloseIcon";
import IconButton from "@/components/ui/IconButton/IconButton";
import cn from "@/lib/helpers/cn";
import { useModalBehavior } from "@/lib/hooks/useModalBehavior";

import { type BadgeItem, type BadgeType } from "../../constants/badges";
import { BADGE_MESSAGES } from "../../constants/messages";
import BadgeLockIcon from "../BadgeLockIcon/BadgeLockIcon";

const SWIPE_THRESHOLD = 40;

interface BadgeDetailModalProps extends Omit<
  ComponentProps<"div">,
  "children" | "onKeyDown"
> {
  badges: readonly BadgeItem[];
  initialBadgeType: BadgeType;
  onClose: () => void;
  onShare?: (badgeType: BadgeType) => void;
}

const BadgeDetailModal = ({
  badges,
  initialBadgeType,
  onClose,
  onShare,
  className,
  ...props
}: BadgeDetailModalProps) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const touch = useRef<{ id: number; startX: number } | null>(null);
  const [dragX, setDragX] = useState<number | null>(null);
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      badges.findIndex((badge) => badge.badgeType === initialBadgeType),
    ),
  );

  useModalBehavior(dialogRef, { onEscape: onClose });

  const current = badges[index];
  if (!current) return null;

  const move = (delta: number) => {
    setIndex((prev) => Math.min(badges.length - 1, Math.max(0, prev + delta)));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") move(-1);
    if (event.key === "ArrowRight") move(1);
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const first = event.touches[0];
    if (event.touches.length > 1 || !first) {
      touch.current = null;
      setDragX(null);
      return;
    }
    touch.current = { id: first.identifier, startX: first.clientX };
  };

  const handleTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    const tracked = touch.current;
    if (!tracked) return;
    const point = Array.from(event.touches).find(
      ({ identifier }) => identifier === tracked.id,
    );
    if (!point) return;
    const delta = point.clientX - tracked.startX;
    const atStart = index === 0 && delta > 0;
    const atEnd = index === badges.length - 1 && delta < 0;
    setDragX(atStart || atEnd ? 0 : delta);
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const tracked = touch.current;
    if (!tracked) return;
    const point = Array.from(event.changedTouches).find(
      ({ identifier }) => identifier === tracked.id,
    );
    if (!point) return;
    touch.current = null;
    setDragX(null);
    const deltaX = point.clientX - tracked.startX;
    if (Math.abs(deltaX) < SWIPE_THRESHOLD) return;
    move(deltaX < 0 ? 1 : -1);
  };

  const handleTouchCancel = () => {
    touch.current = null;
    setDragX(null);
  };

  return (
    <div
      {...props}
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      className={cn(
        "fixed inset-0 z-50 flex flex-col items-center justify-center gap-6.25 px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] outline-none",
        className,
      )}
    >
      <div
        aria-hidden="true"
        data-testid="badge-detail-backdrop"
        className="absolute inset-0 bg-black/30"
        onClick={onClose}
      />
      <div className="relative flex max-h-full min-h-0 w-full max-w-88.5 flex-col items-center gap-2.5 overflow-y-auto rounded-md bg-white px-5 pt-2.5 pb-5 shadow-modal">
        <h2
          id={titleId}
          aria-live="polite"
          className="py-5 text-button-l font-semibold text-gray-700"
        >
          {BADGE_MESSAGES.badgeName(current.name)}
        </h2>
        <div className="flex w-full flex-col items-center gap-5">
          <div className="flex w-full flex-col items-center gap-1.5">
            <div
              role="group"
              aria-label={BADGE_MESSAGES.dotsLabel}
              className="flex items-center justify-center"
            >
              {badges.map((badge, dotIndex) => (
                <button
                  key={badge.badgeType}
                  type="button"
                  aria-label={BADGE_MESSAGES.dotLabel(badge.name)}
                  aria-current={dotIndex === index ? "true" : undefined}
                  onClick={() => setIndex(dotIndex)}
                  className="p-1.5"
                >
                  <span
                    className={cn(
                      "block size-2 rounded-full bg-black",
                      dotIndex !== index && "opacity-20",
                    )}
                  />
                </button>
              ))}
            </div>
            <div className="w-full overflow-hidden">
              <div
                data-testid="badge-detail-track"
                className={cn(
                  "flex w-full",
                  dragX === null &&
                    "transition-transform duration-300 ease-out motion-reduce:transition-none",
                )}
                style={{
                  transform: `translateX(calc(${-index * 100}% + ${dragX ?? 0}px))`,
                }}
              >
                {badges.map((badge, slideIndex) => (
                  <div
                    key={badge.badgeType}
                    aria-hidden={slideIndex === index ? undefined : true}
                    className="flex w-full shrink-0 flex-col items-center gap-1.5"
                  >
                    <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-md bg-gray-50">
                      {badge.acquired ? (
                        <Image
                          src={badge.image}
                          width={300}
                          height={300}
                          alt=""
                          className="size-full"
                        />
                      ) : (
                        <BadgeLockIcon className="size-24 text-gray-200/70" />
                      )}
                    </div>
                    <p className="px-3 py-2.5 text-center text-body-m text-black">
                      {badge.acquired
                        ? badge.acquiredReason
                        : badge.lockedReason}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <Button
            size="m"
            disabled={!current.acquired || !onShare}
            className="h-13.75"
            onClick={() => onShare?.(current.badgeType)}
          >
            {BADGE_MESSAGES.share}
          </Button>
        </div>
      </div>
      <IconButton
        label={BADGE_MESSAGES.close}
        variant="float"
        className="relative shrink-0"
        onClick={onClose}
      >
        <CloseIcon />
      </IconButton>
    </div>
  );
};

export default BadgeDetailModal;
