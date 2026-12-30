"use client";

import { useRouter } from "next/navigation";

import BoardScreen from "@/components/features/board/components/BoardScreen/BoardScreen";
import { HOME_ROUTES } from "@/components/features/home/constants/routes";

export default function MyBoardPage() {
  const router = useRouter();

  return (
    <BoardScreen
      onMenuClick={() => undefined}
      onTabSelect={(tab) => {
        if (tab === "home") router.push(HOME_ROUTES.home);
        if (tab === "friend") router.push(HOME_ROUTES.friends);
      }}
    />
  );
}
