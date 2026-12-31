"use client";

import { type ComponentProps, useId } from "react";

import cn from "@/lib/helpers/cn";

import { type BadgeType } from "../../constants/badges";
import { BADGE_MESSAGES } from "../../constants/messages";
import BadgeCollection from "../BadgeCollection/BadgeCollection";

interface BadgeCollectionSectionProps extends Omit<
  ComponentProps<"section">,
  "children"
> {
  onViewAll: () => void;
  onShare?: (badgeType: BadgeType) => void;
}

const BadgeCollectionSection = ({
  onViewAll,
  onShare,
  className,
  ...props
}: BadgeCollectionSectionProps) => {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn("bg-white px-6.75 pt-8.5 pb-10", className)}
      {...props}
    >
      <div className="mb-3.75 flex h-7.5 items-center justify-between">
        <h2
          id={titleId}
          className="text-body-m leading-7.5 font-medium text-black"
        >
          {BADGE_MESSAGES.sectionTitle}
        </h2>
        <button
          type="button"
          onClick={onViewAll}
          className="flex h-7.5 items-center rounded-full bg-gray-700 px-2.5 text-label leading-none font-medium text-white"
        >
          {BADGE_MESSAGES.viewAll}
        </button>
      </div>
      <BadgeCollection onShare={onShare} />
    </section>
  );
};

export default BadgeCollectionSection;
