"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";

import Button from "@/components/ui/Button/Button";
import ChevronLeftIcon from "@/components/ui/Icon/ChevronLeftIcon";
import IconButton from "@/components/ui/IconButton/IconButton";
import KeywordChip from "@/components/ui/KeywordChip/KeywordChip";
import TomatoSymbol from "@/components/ui/TomatoSymbol/TomatoSymbol";

import { FRIEND_SEARCH_MESSAGES } from "../../../friends/constants/messages";
import { useFriendsQuery } from "../../../friends/queries/useFriendsQuery";
import {
  MESSAGE_MAX_LENGTH,
  STAMP_KEYWORDS,
  type StampKeyword,
} from "../../constants/compose";
import { SEND_STAMP_MESSAGES } from "../../constants/messages";
import { SEND_STAMP_ROUTES } from "../../constants/routes";
import MessageTextarea from "../MessageTextarea/MessageTextarea";

const HOME_PATH = "/";
const KEYWORDS_PER_ROW = STAMP_KEYWORDS.length / 2;

export interface MessageComposePayload {
  keywords: string[];
  message: string;
}

interface MessageComposeScreenProps {
  friendId: string | undefined;
  onComplete?: (payload: MessageComposePayload) => void;
}

const parseFriendId = (value: string | undefined) =>
  value !== undefined && /^[1-9]\d*$/.test(value) ? Number(value) : null;

const MessageComposeScreen = ({
  friendId,
  onComplete,
}: MessageComposeScreenProps) => {
  const router = useRouter();
  const [selectedKeywords, setSelectedKeywords] = useState<StampKeyword[]>([]);
  const [message, setMessage] = useState("");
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

  const handleComplete = () => {
    if (!canComplete) return;
    onComplete?.({
      keywords: STAMP_KEYWORDS.filter((keyword) =>
        selectedKeywords.includes(keyword),
      ),
      message,
    });
  };

  const renderRow = (keywords: readonly StampKeyword[]) => (
    <div className="flex gap-2.5">
      {keywords.map((keyword) => (
        <KeywordChip
          key={keyword}
          label={keyword}
          selected={selectedKeywords.includes(keyword)}
          onToggle={() => toggleKeyword(keyword)}
        />
      ))}
    </div>
  );

  let body: ReactNode = null;
  if (friend) {
    body = (
      <>
        <section className="flex flex-col gap-7.5">
          <h2 className="text-button-l font-medium text-black">
            {SEND_STAMP_MESSAGES.keywordTitle}
          </h2>
          <div
            role="group"
            aria-label={SEND_STAMP_MESSAGES.keywordGroupLabel}
            className="-mx-6.75 flex flex-col gap-2.5 overflow-x-auto px-6.75 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div className="flex w-max flex-col gap-2.5">
              {renderRow(STAMP_KEYWORDS.slice(0, KEYWORDS_PER_ROW))}
              {renderRow(STAMP_KEYWORDS.slice(KEYWORDS_PER_ROW))}
            </div>
          </div>
        </section>
        <MessageTextarea
          label={SEND_STAMP_MESSAGES.messageLabel}
          value={message}
          maxLength={MESSAGE_MAX_LENGTH}
          onValueChange={setMessage}
          className="mt-12"
        />
      </>
    );
  } else if (isError) {
    body = (
      <div className="flex flex-col items-center gap-6">
        <p role="alert" className="text-body-m text-black">
          {SEND_STAMP_MESSAGES.loadFailed}
        </p>
        <Button size="m" onClick={() => void refetch()}>
          {FRIEND_SEARCH_MESSAGES.retry}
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
    <main className="flex min-h-dvh flex-col bg-white px-6.75 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),2rem)]">
      <header className="flex items-center justify-between">
        <IconButton label={SEND_STAMP_MESSAGES.back} onClick={handleBack}>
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
        <Button
          disabled={!canComplete}
          onClick={handleComplete}
          className="mt-auto"
        >
          {SEND_STAMP_MESSAGES.stampButton}
        </Button>
      )}
    </main>
  );
};

export default MessageComposeScreen;
