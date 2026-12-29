"use client";

import { domAnimation, LazyMotion } from "motion/react";
import * as m from "motion/react-m";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";

import Button from "@/components/ui/Button/Button";
import ChevronLeftIcon from "@/components/ui/Icon/ChevronLeftIcon";
import IconButton from "@/components/ui/IconButton/IconButton";
import Toast from "@/components/ui/Toast/Toast";
import { useToast } from "@/components/ui/Toast/useToast";
import TomatoSymbol from "@/components/ui/TomatoSymbol/TomatoSymbol";
import { useFriendsQuery } from "@/lib/friends/queries/useFriendsQuery";

import {
  LONG_PRESS_DURATION_MS,
  MESSAGE_MAX_LENGTH,
  STAMP_KEYWORDS,
  type StampKeyword,
} from "../../constants/compose";
import { SEND_STAMP_MESSAGES } from "../../constants/messages";
import { SEND_STAMP_ROUTES } from "../../constants/routes";
import { useScreenShake } from "../../hooks/useScreenShake";
import { useSendStampMutation } from "../../queries/useSendStampMutation";
import type { SendStampResponse } from "../../schemas/stamp";
import { saveSentStamp } from "../../utils/sentStampStorage";
import KeywordPicker from "../KeywordPicker/KeywordPicker";
import LongPressStampButton from "../LongPressStampButton/LongPressStampButton";
import MessageTextarea from "../MessageTextarea/MessageTextarea";
import StampOverlay from "../StampOverlay/StampOverlay";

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
  const shake = useScreenShake();
  const [selectedKeywords, setSelectedKeywords] = useState<StampKeyword[]>([]);
  const [message, setMessage] = useState("");
  const [isStamped, setIsStamped] = useState(false);
  const { message: toastMessage, showToast } = useToast();
  const sendStamp = useSendStampMutation();
  const { data, isPending, isError, refetch } = useFriendsQuery();

  const parsedId = parseFriendId(friendId);
  const friend =
    parsedId === null ? undefined : data?.find((item) => item.id === parsedId);
  const shouldRedirect = parsedId === null || (data !== undefined && !friend);

  useEffect(() => {
    if (shouldRedirect) router.replace(SEND_STAMP_ROUTES.friendSelect);
  }, [shouldRedirect, router]);

  // 직접 주소로 들어와 돌아갈 이력이 없으면 홈으로 보낸다.
  const handleBack = () => {
    if (isStamped && !sendStamp.isSuccess) {
      setIsStamped(false);
      return;
    }
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.replace(HOME_PATH);
  };

  const toggleKeyword = (keyword: StampKeyword) =>
    setSelectedKeywords((current) =>
      current.includes(keyword)
        ? current.filter((item) => item !== keyword)
        : [...current, keyword],
    );

  const canComplete = selectedKeywords.length > 0 || message.trim().length > 0;

  const handleSend = () => {
    if (!friend || !canComplete || sendStamp.isPending || sendStamp.isSuccess) {
      return;
    }
    sendStamp.mutate(
      {
        receiverId: friend.id,
        keywords: STAMP_KEYWORDS.filter((keyword) =>
          selectedKeywords.includes(keyword),
        ),
        message: message.trim() === "" ? undefined : message,
      },
      {
        onSuccess: (response, request) => {
          saveSentStamp({
            ...response,
            ...request,
            receiverNickname: friend.nickname,
          });
          onSent?.(response);
          router.replace(SEND_STAMP_ROUTES.complete(response.id));
        },
        onError: () => showToast(SEND_STAMP_MESSAGES.sendFailed),
      },
    );
  };

  let body: ReactNode = null;
  if (friend) {
    body = (
      <>
        <KeywordPicker
          selected={selectedKeywords}
          disabled={isStamped}
          onToggle={toggleKeyword}
        />
        <div className="relative mt-12">
          <MessageTextarea
            label={SEND_STAMP_MESSAGES.messageLabel}
            value={message}
            maxLength={MESSAGE_MAX_LENGTH}
            readOnly={isStamped}
            onValueChange={setMessage}
          />
          {isStamped && (
            <StampOverlay
              title={SEND_STAMP_MESSAGES.stampTitle}
              onImpact={shake.shake}
            />
          )}
        </div>
      </>
    );
  } else if (isError) {
    body = (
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
    body = (
      <p role="status" className="text-center text-body-m text-gray-700">
        {SEND_STAMP_MESSAGES.loading}
      </p>
    );
  }

  return (
    <LazyMotion features={domAnimation}>
      <m.main
        style={{ x: shake.x, y: shake.y }}
        className="flex min-h-dvh flex-col bg-white px-6.75 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),2rem)]"
      >
        <header className="flex items-center justify-between">
          <IconButton
            label={SEND_STAMP_MESSAGES.back}
            disabled={sendStamp.isPending}
            onClick={handleBack}
          >
            <ChevronLeftIcon />
          </IconButton>
          {friend && (
            <h1 className="flex items-center gap-1">
              <TomatoSymbol aria-hidden="true" className="h-5 w-6" />
              <span className="flex items-end gap-1 font-medium">
                <span className="text-button-l text-logo-red">
                  {SEND_STAMP_MESSAGES.to}
                </span>
                <span className="text-h3 text-black">{friend.nickname}</span>
              </span>
            </h1>
          )}
        </header>
        <div className="mt-12">{body}</div>
        {friend && (
          <LongPressStampButton
            label={SEND_STAMP_MESSAGES.stampButton}
            hint={SEND_STAMP_MESSAGES.stampHint}
            durationMs={LONG_PRESS_DURATION_MS}
            disabled={!canComplete}
            onComplete={() => setIsStamped(true)}
            stamped={isStamped}
            stampedLabel={SEND_STAMP_MESSAGES.sendButton}
            stampedNotice={SEND_STAMP_MESSAGES.stamped}
            sendDisabled={sendStamp.isPending || sendStamp.isSuccess}
            onSend={handleSend}
          />
        )}
        <Toast message={toastMessage} />
      </m.main>
    </LazyMotion>
  );
};

export default MessageComposeScreen;
