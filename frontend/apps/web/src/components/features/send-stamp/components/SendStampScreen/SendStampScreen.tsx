"use client";

import { useRouter } from "next/navigation";

import FriendSelectSheet from "../FriendSelectSheet/FriendSelectSheet";

const HOME_PATH = "/";

const SendStampScreen = () => {
  const router = useRouter();

  // 직접 주소로 들어와 돌아갈 이력이 없으면 홈으로 보낸다.
  const handleClose = () => {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.replace(HOME_PATH);
  };

  return <FriendSelectSheet open onClose={handleClose} />;
};

export default SendStampScreen;
