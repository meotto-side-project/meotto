"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import Button from "@/components/ui/Button/Button";
import { navigateTo } from "@/lib/helpers/navigateTo";

import { getAppStoreUrl } from "../../constants/appStore";
import { GUEST_HOME_MESSAGES } from "../../constants/guestMessages";
import { HOME_ROUTES } from "../../constants/routes";
import { isMemberSession } from "../../utils/isMemberSession";

const GuestHomeCreateBoardButton = () => {
  const router = useRouter();
  const appStoreUrl = getAppStoreUrl();
  const [checking, setChecking] = useState(false);

  const handleClick = async () => {
    setChecking(true);
    const member = await isMemberSession();
    if (member) {
      router.push(HOME_ROUTES.myBoard);
      return;
    }
    setChecking(false);
    if (appStoreUrl) navigateTo(appStoreUrl);
  };

  return (
    <Button disabled={!appStoreUrl || checking} onClick={handleClick}>
      {GUEST_HOME_MESSAGES.createBoard}
    </Button>
  );
};

export default GuestHomeCreateBoardButton;
