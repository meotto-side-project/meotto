import Image from "next/image";
import { type ComponentProps } from "react";

import cn from "@/lib/helpers/cn";

import { BOARD_MESSAGES } from "../../constants/messages";
import { type BoardStamp } from "../../schemas/board";

interface BoardStampCellProps extends ComponentProps<"li"> {
  stamp?: BoardStamp;
  selected?: boolean;
  dimmed?: boolean;
  onStampSelect?: (stampId: number) => void;
}

const STAMP_VIEWS = {
  unread: {
    src: "/images/board/stamp-blue.svg",
    label: BOARD_MESSAGES.stampUnread,
  },
  read: {
    src: "/images/board/stamp-red.svg",
    label: BOARD_MESSAGES.stampRead,
  },
  empty: {
    src: "/images/board/stamp-empty.svg",
    label: null,
  },
} as const;

const getStampView = (stamp?: BoardStamp) => {
  if (!stamp) {
    return STAMP_VIEWS.empty;
  }
  return stamp.read ? STAMP_VIEWS.read : STAMP_VIEWS.unread;
};

const SELECTED_OUTLINE =
  "[filter:drop-shadow(2px_0_0_white)_drop-shadow(-2px_0_0_white)_drop-shadow(0_2px_0_white)_drop-shadow(0_-2px_0_white)]";

const BoardStampCell = ({
  stamp,
  selected = false,
  dimmed = false,
  onStampSelect,
  className,
  ...props
}: BoardStampCellProps) => {
  const view = getStampView(stamp);
  const image = (
    <Image
      src={view.src}
      alt=""
      aria-hidden="true"
      fill
      sizes="58px"
      className={cn(
        "object-contain",
        selected && stamp && onStampSelect && SELECTED_OUTLINE,
      )}
    />
  );

  return (
    <li
      aria-hidden={view.label === null ? true : undefined}
      className={cn("relative", className)}
      {...props}
    >
      {stamp && onStampSelect ? (
        <button
          type="button"
          aria-pressed={selected}
          data-dimmed={dimmed}
          onClick={() => onStampSelect(stamp.id)}
          className={cn(
            "absolute inset-0 rounded-full transition-opacity focus-visible:outline-2 focus-visible:outline-gray-800",
            dimmed && "opacity-30",
          )}
        >
          {image}
          <span className="sr-only">{view.label}</span>
        </button>
      ) : (
        <>
          {image}
          {view.label !== null && <span className="sr-only">{view.label}</span>}
        </>
      )}
    </li>
  );
};

export default BoardStampCell;
