import Image from "next/image";
import { type ComponentProps } from "react";

import cn from "@/lib/helpers/cn";

import { type BadgeItem } from "../../constants/badges";
import { BADGE_MESSAGES } from "../../constants/messages";
import BadgeLockIcon from "../BadgeLockIcon/BadgeLockIcon";

interface BadgeTileProps extends Omit<ComponentProps<"button">, "children"> {
  badge: BadgeItem;
}

const BadgeTile = ({
  badge,
  type = "button",
  className,
  ...props
}: BadgeTileProps) => {
  return (
    <button
      type={type}
      aria-label={BADGE_MESSAGES.tileLabel(badge.name, badge.acquired)}
      className={cn("flex w-full flex-col items-center gap-3.75", className)}
      {...props}
    >
      <span className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-md bg-gray-50">
        {badge.acquired ? (
          <Image
            src={badge.image}
            width={108}
            height={108}
            alt=""
            className="size-full"
          />
        ) : (
          <BadgeLockIcon className="size-9 text-gray-200/70" />
        )}
      </span>
      <span
        aria-hidden="true"
        className="text-label leading-7.5 font-medium text-gray-700"
      >
        {badge.name}
      </span>
    </button>
  );
};

export default BadgeTile;
