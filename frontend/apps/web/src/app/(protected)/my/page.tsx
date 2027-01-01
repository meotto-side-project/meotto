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
import { useNewLettersQuery } from "@/components/features/home/queries/useNewLettersQuery";
import NewTomatoBanner from "@/components/features/notification/components/NewTomatoBanner/NewTomatoBanner";
import { useMeQuery } from "@/lib/member/useMeQuery";

export default function MyBoardPage() {
  const router = useRouter();
  const [accountOpen, setAccountOpen] = useState(false);
  const me = useMeQuery();
  const newLetters = useNewLettersQuery();

  // 캐시에 남은 옛 목록을 쓰면 편지를 다 읽고 돌아왔을 때 배너가 잠깐 보이므로,
  // 이번 진입에서 새로 조회한 목록만 쓴다.
  const canShowNotice = newLetters.isSuccess && newLetters.isFetchedAfterMount;

  return (
    <>
      <BoardScreen
        notice={
          me.data &&
          canShowNotice && (
            <NewTomatoBanner
              key={me.data.id}
              memberId={me.data.id}
              nickname={me.data.nickname}
              unreadLetterIds={newLetters.data.map(({ id }) => id)}
            />
          )
        }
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
