"use client";

import { useState } from "react";

import Button from "@/components/ui/Button/Button";

import { type BadgeType } from "../../constants/badges";
import { BADGE_MESSAGES } from "../../constants/messages";
import { useBadgesQuery } from "../../queries/useBadgesQuery";
import BadgeDetailModal from "../BadgeDetailModal/BadgeDetailModal";
import BadgeShareSheet from "../BadgeShareSheet/BadgeShareSheet";
import BadgeTile from "../BadgeTile/BadgeTile";

interface BadgeCollectionProps {
  onShare?: (badgeType: BadgeType) => void;
}

const BadgeCollection = ({ onShare }: BadgeCollectionProps) => {
  const badges = useBadgesQuery();
  const [selected, setSelected] = useState<BadgeType | null>(null);
  const [sharing, setSharing] = useState<BadgeType | null>(null);

  if (badges.isPending) {
    return (
      <p role="status" className="text-body-m text-gray-500">
        {BADGE_MESSAGES.loading}
      </p>
    );
  }

  if (badges.data === undefined) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="text-body-m text-gray-500">
          {BADGE_MESSAGES.loadFailed}
        </p>
        <Button
          size="m"
          variant="secondary"
          disabled={badges.isFetching}
          onClick={() => void badges.refetch()}
        >
          {BADGE_MESSAGES.retry}
        </Button>
      </div>
    );
  }

  const sharingBadge = badges.data.find(
    (badge) => badge.badgeType === sharing && badge.acquired,
  );

  const handleShare = (badgeType: BadgeType) => {
    onShare?.(badgeType);
    setSharing(badgeType);
  };

  return (
    <>
      <ul
        aria-label={BADGE_MESSAGES.gridLabel}
        className="grid grid-cols-3 gap-x-2.5 gap-y-5"
      >
        {badges.data.map((badge) => (
          <li key={badge.badgeType}>
            <BadgeTile
              badge={badge}
              onClick={() => setSelected(badge.badgeType)}
            />
          </li>
        ))}
      </ul>
      {selected && (
        <BadgeDetailModal
          badges={badges.data}
          initialBadgeType={selected}
          onClose={() => setSelected(null)}
          onShare={handleShare}
          className={sharingBadge && "invisible"}
        />
      )}
      {sharingBadge && (
        <BadgeShareSheet
          badge={sharingBadge}
          onClose={() => setSharing(null)}
        />
      )}
    </>
  );
};

export default BadgeCollection;
