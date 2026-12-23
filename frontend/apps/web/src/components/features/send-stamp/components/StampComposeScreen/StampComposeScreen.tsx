"use client";

import { domAnimation, LazyMotion } from "motion/react";
import * as m from "motion/react-m";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";

import ChevronLeftIcon from "@/components/ui/Icon/ChevronLeftIcon";
import IconButton from "@/components/ui/IconButton/IconButton";
import Toast from "@/components/ui/Toast/Toast";
import { useToast } from "@/components/ui/Toast/useToast";
import TomatoSymbol from "@/components/ui/TomatoSymbol/TomatoSymbol";

import {
  LONG_PRESS_DURATION_MS,
  MESSAGE_MAX_LENGTH,
  STAMP_KEYWORDS,
  type StampKeyword,
} from "../../constants/compose";
import { SEND_STAMP_MESSAGES } from "../../constants/messages";
import { useScreenShake } from "../../hooks/useScreenShake";
import { useSendStampMutation } from "../../queries/useSendStampMutation";
import type { SendStampRequest, SendStampResponse } from "../../schemas/stamp";
import KeywordPicker from "../KeywordPicker/KeywordPicker";
import LongPressStampButton from "../LongPressStampButton/LongPressStampButton";
import MessageTextarea from "../MessageTextarea/MessageTextarea";
import StampOverlay from "../StampOverlay/StampOverlay";

// 키워드는 칩 순서로 정렬하고, 공백만 있는 메시지는 undefined로 바꾼 값이다.
export interface StampContent {
  keywords: StampKeyword[];
  message: string | undefined;
}

export interface StampComposeReceiver {
  nickname: string;
  toRequest: (content: StampContent) => SendStampRequest;
}

interface StampComposeScreenProps {
  receiver: StampComposeReceiver | undefined;
  fallback?: ReactNode;
  onSent?: (response: SendStampResponse, request: SendStampRequest) => void;
  getErrorMessage?: (error: Error) => string;
  backFallbackPath?: string;
}

const StampComposeScreen = ({
  receiver,
  fallback = null,
  onSent,
  getErrorMessage,
  backFallbackPath,
}: StampComposeScreenProps) => {
  const router = useRouter();
  const shake = useScreenShake();
  const [selectedKeywords, setSelectedKeywords] = useState<StampKeyword[]>([]);
  const [message, setMessage] = useState("");
  const [isStamped, setIsStamped] = useState(false);
  const { message: toastMessage, showToast } = useToast();
  const sendStamp = useSendStampMutation();

  // 직접 주소로 들어와 돌아갈 이력이 없으면 backFallbackPath로 보내고, 없으면 화면에 머문다.
  const handleBack = () => {
    if (isStamped && !sendStamp.isSuccess) {
      setIsStamped(false);
      return;
    }
    if (window.history.length > 1) {
      router.back();
      return;
    }
    if (backFallbackPath !== undefined) router.replace(backFallbackPath);
  };

  const toggleKeyword = (keyword: StampKeyword) =>
    setSelectedKeywords((current) =>
      current.includes(keyword)
        ? current.filter((item) => item !== keyword)
        : [...current, keyword],
    );

  const canComplete = selectedKeywords.length > 0 || message.trim().length > 0;

  const handleSend = () => {
    if (
      !receiver ||
      !canComplete ||
      sendStamp.isPending ||
      sendStamp.isSuccess
    ) {
      return;
    }
    const request = receiver.toRequest({
      keywords: STAMP_KEYWORDS.filter((keyword) =>
        selectedKeywords.includes(keyword),
      ),
      message: message.trim() === "" ? undefined : message,
    });
    sendStamp.mutate(request, {
      onSuccess: (response) => onSent?.(response, request),
      onError: (error) =>
        showToast(getErrorMessage?.(error) ?? SEND_STAMP_MESSAGES.sendFailed),
    });
  };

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
          {receiver && (
            <h1 className="flex items-center gap-1">
              <TomatoSymbol aria-hidden="true" className="h-5 w-6" />
              <span className="flex items-end gap-1 font-medium">
                <span className="text-button-l text-logo-red">
                  {SEND_STAMP_MESSAGES.to}
                </span>
                <span className="text-h3 text-black">{receiver.nickname}</span>
              </span>
            </h1>
          )}
        </header>
        <div className="mt-12">
          {receiver ? (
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
          ) : (
            fallback
          )}
        </div>
        {receiver && (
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

export default StampComposeScreen;
