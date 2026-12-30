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
      className={cn("bg-white px-6.75 py-6", className)}
      {...props}
    >
      <div className="mb-3.75 flex items-center justify-between">
        <h2
          id={titleId}
          className="text-body-m leading-7.5 font-medium text-black"
        >
          {BADGE_MESSAGES.sectionTitle}
        </h2>
        <button
          type="button"
          onClick={onViewAll}
          className="rounded-md bg-gray-700 p-2.5 text-label leading-7.5 font-medium text-white"
        >
          {BADGE_MESSAGES.viewAll}
        </button>
      </div>
      <BadgeCollection onShare={onShare} />
    </section>
  );
};

export default BadgeCollectionSection;
