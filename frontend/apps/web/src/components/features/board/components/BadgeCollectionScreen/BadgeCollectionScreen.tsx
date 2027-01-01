"use client";

import { type ComponentProps } from "react";

import ChevronLeftIcon from "@/components/ui/Icon/ChevronLeftIcon";
import IconButton from "@/components/ui/IconButton/IconButton";
import cn from "@/lib/helpers/cn";

import { type BadgeType } from "../../constants/badges";
import { BADGE_MESSAGES } from "../../constants/messages";
import BadgeCollection from "../BadgeCollection/BadgeCollection";

interface BadgeCollectionScreenProps extends Omit<
  ComponentProps<"main">,
  "children"
> {
  onBack: () => void;
  onShare?: (badgeType: BadgeType) => void;
}

const BadgeCollectionScreen = ({
  onBack,
  onShare,
  className,
  ...props
}: BadgeCollectionScreenProps) => {
  return (
    <main
      className={cn(
        "min-h-dvh bg-white px-6.75 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)]",
        className,
      )}
      {...props}
    >
      <header className="mb-5 flex items-center justify-between py-2.5">
        <IconButton label={BADGE_MESSAGES.back} onClick={onBack}>
          <ChevronLeftIcon />
        </IconButton>
        <h1 className="text-h3 leading-7.5 font-medium text-black">
          {BADGE_MESSAGES.sectionTitle}
        </h1>
        <span aria-hidden="true" className="size-11.5 shrink-0" />
      </header>
      <BadgeCollection onShare={onShare} />
    </main>
  );
};

export default BadgeCollectionScreen;
