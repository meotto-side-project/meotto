"use client";

import { type ComponentProps, useState } from "react";

import BellIcon from "@/components/ui/Icon/BellIcon";
import CloseIcon from "@/components/ui/Icon/CloseIcon";
import cn from "@/lib/helpers/cn";

import { NEW_TOMATO_BANNER_MESSAGES } from "../../constants/messages";
import {
  readDismissedLetterId,
  saveDismissedLetterId,
} from "../../utils/newTomatoBannerStorage";

interface NewTomatoBannerProps extends Omit<ComponentProps<"div">, "children"> {
  memberId: number;
  nickname: string;
  unreadLetterIds: readonly number[];
}

const NewTomatoBanner = ({
  memberId,
  nickname,
  unreadLetterIds,
  className,
  ...props
}: NewTomatoBannerProps) => {
  const [dismissedId, setDismissedId] = useState(() =>
    readDismissedLetterId(memberId),
  );

  if (unreadLetterIds.length === 0) return null;

  // 개수로 비교하면 일부를 읽은 뒤 새 토마토가 와서 개수가 같아진 경우를 놓치므로 id로 비교한다.
  const latestId = Math.max(...unreadLetterIds);
  if (dismissedId !== null && latestId <= dismissedId) return null;

  const handleClose = () => {
    setDismissedId(latestId);
    saveDismissedLetterId(memberId, latestId);
  };

  return (
    <div
      className={cn(
        "mt-6.5 mb-3.5 flex min-h-18.25 items-center bg-gray-800 py-2 pr-5.75 pl-7.25 text-white",
        className,
      )}
      {...props}
    >
      <BellIcon className="shrink-0" />
      <p
        role="status"
        className="ml-3.25 min-w-0 flex-1 text-body-m font-medium break-keep wrap-break-word"
      >
        {NEW_TOMATO_BANNER_MESSAGES.arrived(nickname)}
      </p>
      <button
        type="button"
        aria-label={NEW_TOMATO_BANNER_MESSAGES.close}
        onClick={handleClose}
        className="flex size-11 shrink-0 items-center justify-center"
      >
        <CloseIcon className="size-8" />
      </button>
    </div>
  );
};

export default NewTomatoBanner;
