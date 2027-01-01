"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { ApiError } from "@/lib/api/ApiError";

import { STAMP_ERROR_NAMES } from "../../constants/errorNames";
import { SEND_STAMP_MESSAGES } from "../../constants/messages";
import { stampQueryKeys } from "../../constants/queryKeys";
import { SEND_STAMP_ROUTES } from "../../constants/routes";
import { saveSentStampViewKey } from "../../utils/sentStampStorage";
import { toSentStamp } from "../../utils/toSentStamp";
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

// 비회원은 돌아갈 이력이 없을 때 보낼 화면이 없다(홈은 로그인 경로, /s/{token}은 이 화면으로 다시 온다).
// 그래서 backFallbackPath를 두지 않고, 이력이 없으면 StampComposeScreen이 뒤로가기 버튼을 숨긴다.
const GuestMessageComposeScreen = ({
  token,
  receiverNickname,
}: GuestMessageComposeScreenProps) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  return (
    <StampComposeScreen
      receiver={{
        nickname: receiverNickname,
        toRequest: (content) => ({ shareLinkToken: token, ...content }),
      }}
      onSent={(response, request) => {
        queryClient.setQueryData(
          stampQueryKeys.sent("guest", response.id),
          toSentStamp(response, request, receiverNickname),
        );
        if (response.viewKey !== null) {
          saveSentStampViewKey(response.id, response.viewKey);
        }
        router.replace(SEND_STAMP_ROUTES.guestComplete(token, response.id));
      }}
      getErrorMessage={getErrorMessage}
    />
  );
};

export default GuestMessageComposeScreen;
