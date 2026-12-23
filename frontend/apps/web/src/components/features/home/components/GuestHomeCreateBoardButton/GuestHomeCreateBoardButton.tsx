"use client";

import Button from "@/components/ui/Button/Button";
import { navigateTo } from "@/lib/helpers/navigateTo";

import { getAppStoreUrl } from "../../constants/appStore";
import { GUEST_HOME_MESSAGES } from "../../constants/guestMessages";

const GuestHomeCreateBoardButton = () => {
  const appStoreUrl = getAppStoreUrl();

  return (
    <Button
      disabled={!appStoreUrl}
      onClick={() => {
        if (appStoreUrl) navigateTo(appStoreUrl);
      }}
    >
      {GUEST_HOME_MESSAGES.createBoard}
    </Button>
  );
};

export default GuestHomeCreateBoardButton;
