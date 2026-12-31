"use client";

import { useRouter } from "next/navigation";

import BadgeCollectionScreen from "@/components/features/board/components/BadgeCollectionScreen/BadgeCollectionScreen";
import { BOARD_ROUTES } from "@/components/features/board/constants/routes";

export default function BadgesPage() {
  const router = useRouter();

  // 직접 주소로 들어와 돌아갈 이력이 없으면 칭찬판으로 보낸다.
  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.replace(BOARD_ROUTES.home);
  };

  return <BadgeCollectionScreen onBack={handleBack} />;
}
