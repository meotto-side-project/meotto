"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";

import Button from "@/components/ui/Button/Button";
import { useFriendsQuery } from "@/lib/friends/queries/useFriendsQuery";

import { SEND_STAMP_MESSAGES } from "../../constants/messages";
import { SEND_STAMP_ROUTES } from "../../constants/routes";
import type { SendStampResponse } from "../../schemas/stamp";
import { saveSentStamp } from "../../utils/sentStampStorage";
import StampComposeScreen, {
  type StampComposeReceiver,
} from "../StampComposeScreen/StampComposeScreen";

const HOME_PATH = "/";

interface MessageComposeScreenProps {
  friendId: string | undefined;
  onSent?: (response: SendStampResponse) => void;
}

const parseFriendId = (value: string | undefined) =>
  value !== undefined && /^[1-9]\d*$/.test(value) ? Number(value) : null;

const MessageComposeScreen = ({
  friendId,
  onSent,
}: MessageComposeScreenProps) => {
  const router = useRouter();
  const { data, isPending, isError, refetch } = useFriendsQuery();

  const parsedId = parseFriendId(friendId);
  const friend =
    parsedId === null ? undefined : data?.find((item) => item.id === parsedId);
  const shouldRedirect = parsedId === null || (data !== undefined && !friend);

  useEffect(() => {
    if (shouldRedirect) router.replace(SEND_STAMP_ROUTES.friendSelect);
  }, [shouldRedirect, router]);

  const receiver: StampComposeReceiver | undefined = friend && {
    nickname: friend.nickname,
    toRequest: (content) => ({ receiverId: friend.id, ...content }),
  };

  let fallback: ReactNode = null;
  if (isError) {
    fallback = (
      <div className="flex flex-col items-center gap-6">
        <p role="alert" className="text-body-m text-black">
          {SEND_STAMP_MESSAGES.loadFailed}
        </p>
        <Button size="m" onClick={() => void refetch()}>
          {SEND_STAMP_MESSAGES.retry}
        </Button>
      </div>
    );
  } else if (isPending) {
    fallback = (
      <p role="status" className="text-center text-body-m text-gray-700">
        {SEND_STAMP_MESSAGES.loading}
      </p>
    );
  }

  return (
    <StampComposeScreen
      receiver={receiver}
      fallback={fallback}
      onSent={(response, request) => {
        const saved =
          friend !== undefined &&
          saveSentStamp({
            ...response,
            ...request,
            receiverNickname: friend.nickname,
          });
        onSent?.(response);
        if (!saved) {
          return {
            notice: SEND_STAMP_MESSAGES.completeTitle,
            redirectTo: HOME_PATH,
          };
        }
        router.replace(SEND_STAMP_ROUTES.complete(response.id));
      }}
      backFallbackPath={HOME_PATH}
    />
  );
};

export default MessageComposeScreen;
