import Image from "next/image";
import { type ComponentProps } from "react";

import { BOARD_MESSAGES } from "../../constants/messages";
import { type BoardStamp } from "../../schemas/board";

interface BoardStampCellProps extends ComponentProps<"li"> {
  stamp?: BoardStamp;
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

const BoardStampCell = ({ stamp, ...props }: BoardStampCellProps) => {
  const view = getStampView(stamp);

  return (
    <li aria-hidden={view.label === null ? true : undefined} {...props}>
      <Image
        src={view.src}
        width={58}
        height={49}
        alt=""
        aria-hidden="true"
        className="size-full object-contain"
      />
      {view.label !== null && <span className="sr-only">{view.label}</span>}
    </li>
  );
};

export default BoardStampCell;
