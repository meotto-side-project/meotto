"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import AccountManageSheet from "@/components/features/account/components/AccountManageSheet/AccountManageSheet";
import BadgeCollectionSection from "@/components/features/board/components/BadgeCollectionSection/BadgeCollectionSection";
import BoardFriendsSection from "@/components/features/board/components/BoardFriendsSection/BoardFriendsSection";
import BoardScreen from "@/components/features/board/components/BoardScreen/BoardScreen";
import TopKeywordsSection from "@/components/features/board/components/TopKeywordsSection/TopKeywordsSection";
import { BOARD_ROUTES } from "@/components/features/board/constants/routes";
import { HOME_ROUTES } from "@/components/features/home/constants/routes";

export default function MyBoardPage() {
  const router = useRouter();
  const [accountOpen, setAccountOpen] = useState(false);

  return (
    <>
      <BoardScreen
        onMenuClick={() => setAccountOpen(true)}
        onTabSelect={(tab) => {
          if (tab === "home") router.push(HOME_ROUTES.home);
          if (tab === "friend") router.push(HOME_ROUTES.friends);
        }}
      >
        <BadgeCollectionSection
          className="mt-9"
          onViewAll={() => router.push(BOARD_ROUTES.badges)}
        />
        <TopKeywordsSection />
        <BoardFriendsSection />
      </BoardScreen>
      <AccountManageSheet
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
      />
    </>
  );
}
