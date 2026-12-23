"use client";

import { useRouter } from "next/navigation";

import { ApiError } from "@/lib/api/ApiError";

import { STAMP_ERROR_NAMES } from "../../constants/errorNames";
import { SEND_STAMP_MESSAGES } from "../../constants/messages";
import { SEND_STAMP_ROUTES } from "../../constants/routes";
import StampComposeScreen from "../StampComposeScreen/StampComposeScreen";

interface GuestMessageComposeScreenProps {
  token: string;
  receiverNickname: string;
}

const EXPIRED_LINK_ERROR_NAMES: readonly string[] = [
  STAMP_ERROR_NAMES.shareLinkNotFound,
  STAMP_ERROR_NAMES.shareLinkInvalid,
];

const getErrorMessage = (error: Error) =>
  error instanceof ApiError && EXPIRED_LINK_ERROR_NAMES.includes(error.code)
    ? SEND_STAMP_MESSAGES.linkExpired
    : SEND_STAMP_MESSAGES.sendFailed;

// 비회원은 돌아갈 이력이 없을 때 보낼 화면이 없다(홈은 로그인 경로). 그래서 backFallbackPath를 두지 않는다.
const GuestMessageComposeScreen = ({
  token,
  receiverNickname,
}: GuestMessageComposeScreenProps) => {
  const router = useRouter();

  return (
    <StampComposeScreen
      receiver={{
        nickname: receiverNickname,
        toRequest: (content) => ({ shareLinkToken: token, ...content }),
      }}
      onSent={() => router.replace(SEND_STAMP_ROUTES.guestHome(token))}
      getErrorMessage={getErrorMessage}
    />
  );
};

export default GuestMessageComposeScreen;
