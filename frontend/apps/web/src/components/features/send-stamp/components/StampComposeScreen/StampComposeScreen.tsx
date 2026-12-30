"use client";

import { domAnimation, LazyMotion } from "motion/react";
import * as m from "motion/react-m";
import { useRouter } from "next/navigation";
import {
  type ReactNode,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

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

// 전달 완료 화면을 띄울 수 없을 때(브라우저 저장소를 못 쓰는 환경) onSent가 돌려주는 대체 안내.
// 토스트로 전달 사실을 알린 뒤 redirectTo로 replace한다.
export interface StampSentFallback {
  notice: string;
  redirectTo: string;
}

// 토스트를 읽을 시간을 두고 이동한다. 성공 뒤에는 전송 버튼이 막혀 있어 다시 보낼 수 없다.
export const SENT_FALLBACK_REDIRECT_MS = 1500;

interface StampComposeScreenProps {
  receiver: StampComposeReceiver | undefined;
  fallback?: ReactNode;
  onSent?: (
    response: SendStampResponse,
    request: SendStampRequest,
  ) => StampSentFallback | void;
  getErrorMessage?: (error: Error) => string;
  backFallbackPath?: string;
}

// 이력 길이는 화면에 머무는 동안 바뀌지 않으므로 구독할 이벤트가 없다.
const subscribeNothing = () => () => {};
const readHasHistory = () => window.history.length > 1;
const readNoHistory = () => false;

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
  const [sentFallback, setSentFallback] = useState<StampSentFallback | null>(
    null,
  );

  useEffect(() => {
    if (!sentFallback) {
      return;
    }
    const timer = setTimeout(
      () => router.replace(sentFallback.redirectTo),
      SENT_FALLBACK_REDIRECT_MS,
    );
    return () => clearTimeout(timer);
  }, [sentFallback, router]);
  // window.history는 브라우저에서만 읽을 수 있다. 서버 렌더에서는 이력이 없는 것으로 보고 하이드레이션 뒤에 다시 읽는다.
  const hasHistory = useSyncExternalStore(
    subscribeNothing,
    readHasHistory,
    readNoHistory,
  );

  const canCancelStamp = isStamped && !sendStamp.isSuccess;
  // backFallbackPath가 없으면 이력 없이 들어왔을 때 갈 곳이 없다(비회원). 눌러도 반응 없는 버튼은 숨긴다.
  // 도장을 찍은 뒤의 `<`는 도장 취소라 이력과 관계없이 보여 준다.
  const showBack =
    backFallbackPath !== undefined || hasHistory || canCancelStamp;

  // 직접 주소로 들어와 돌아갈 이력이 없으면 backFallbackPath로 보낸다.
  const handleBack = () => {
    if (canCancelStamp) {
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
      onSuccess: (response) => {
        const result = onSent?.(response, request);
        if (result) {
          showToast(result.notice);
          setSentFallback(result);
        }
      },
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
          {showBack ? (
            <IconButton
              label={SEND_STAMP_MESSAGES.back}
              disabled={sendStamp.isPending}
              onClick={handleBack}
            >
              <ChevronLeftIcon />
            </IconButton>
          ) : (
            // 버튼을 숨겨도 To 헤더가 오른쪽에 남도록 같은 크기 자리를 둔다.
            <span aria-hidden="true" className="size-11.5 shrink-0" />
          )}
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
