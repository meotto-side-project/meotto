"use client";

import { useRouter } from "next/navigation";
import { type ComponentProps, useEffect, useRef, useState } from "react";

import Button from "@/components/ui/Button/Button";
import LetterCard from "@/components/ui/LetterCard/LetterCard";
import cn from "@/lib/helpers/cn";

import { SEND_STAMP_MESSAGES } from "../../constants/messages";
import { useSentStamp } from "../../hooks/useSentStamp";
import type { SentStamp } from "../../schemas/sentStamp";
import { clearSentStamp, readRawSentStamp } from "../../utils/sentStampStorage";

interface SendCompleteScreenProps extends Omit<
  ComponentProps<"main">,
  "children"
> {
  stampId: string;
  homePath: string;
}

const parseStampId = (value: string) =>
  /^[1-9]\d*$/.test(value) ? Number(value) : null;

// 뒤로가기를 막으려고 한 번 더 쌓은 history 항목에 붙이는 표시.
const HISTORY_GUARD_KEY = "meottoSendCompleteGuard";

const isOnHistoryGuard = () =>
  (window.history.state as Record<string, unknown> | null)?.[
    HISTORY_GUARD_KEY
  ] === true;

const SendCompleteScreen = ({
  stampId,
  homePath,
  className,
  ...props
}: SendCompleteScreenProps) => {
  const router = useRouter();
  const stored = useSentStamp(parseStampId(stampId));
  // 확인이나 뒤로가기로 저장값을 지운 뒤 다시 그려져도, 이동이 끝날 때까지 처음 읽은 카드를 유지한다.
  const [stamp, setStamp] = useState<SentStamp | null | undefined>(undefined);
  if (stamp === undefined && stored !== undefined) {
    setStamp(stored);
  }
  // 확인으로 시작한 뒤로 이동이 popstate로 끝나기 전에 다시 눌러 한 칸 더 뒤로 가지 않게 막는다.
  const backPendingRef = useRef(false);

  useEffect(() => {
    if (stamp === null) {
      router.replace(homePath);
    }
  }, [stamp, homePath, router]);

  // 브라우저와 안드로이드 웹뷰의 뒤로가기가 작성 화면으로 돌아가지 않도록 같은 주소를 표시와 함께
  // 한 번 더 쌓고, 뒤로가기로 표시 없는 항목에 도착하면(popstate) 홈으로 보낸다.
  // 이미 표시 항목 위에 있으면(개발 모드 이중 실행, 새로고침) 다시 쌓지 않는다.
  useEffect(() => {
    if (!stamp) {
      return;
    }
    // Next는 떠난 화면을 Activity로 숨겨 상태째 남겨 둔다. 확인 뒤 뒤로가기로 다시 보이면
    // 지운 저장값 대신 남은 카드가 보이므로, 다시 보일 때(effect 재실행) 저장값을 다시 확인한다.
    if (readRawSentStamp(stamp.id) === null) {
      router.replace(homePath);
      return;
    }
    if (!isOnHistoryGuard()) {
      window.history.pushState(
        { [HISTORY_GUARD_KEY]: true },
        "",
        window.location.href,
      );
    }
    const handlePopState = () => {
      backPendingRef.current = false;
      // 앞으로 가기로 표시 항목에 다시 온 경우는 그대로 둔다.
      if (isOnHistoryGuard()) {
        return;
      }
      clearSentStamp(stamp.id);
      router.replace(homePath);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [stamp, homePath, router]);

  // 표시 항목 위에서 바로 홈으로 replace하면 [완료, 홈]이 남아 홈의 첫 뒤로가기가 완료 화면을 거쳐
  // 다시 홈으로 와서 아무 일 없는 것처럼 보인다. 뒤로가기와 같은 길(표시 항목을 빼고 popstate에서
  // 완료 항목을 홈으로 replace)로 보내 완료 화면이 history에 남지 않게 한다.
  const handleConfirm = () => {
    if (backPendingRef.current) {
      return;
    }
    if (stamp && isOnHistoryGuard()) {
      backPendingRef.current = true;
      window.history.back();
      return;
    }
    if (stamp) {
      clearSentStamp(stamp.id);
    }
    router.replace(homePath);
  };

  return (
    <main
      className={cn(
        "flex min-h-dvh flex-col bg-linear-to-b from-sky to-white/0 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),2rem)]",
        className,
      )}
      {...props}
    >
      {stamp && (
        <>
          <h1 className="mt-16 text-center text-h2 font-medium text-gray-700">
            {SEND_STAMP_MESSAGES.completeTitle}
          </h1>
          <div className="mt-12.5 px-6.75">
            <LetterCard
              className="mx-auto max-w-81.25"
              createdAt={stamp.createdAt}
              label={SEND_STAMP_MESSAGES.to}
              name={stamp.receiverNickname}
              keywords={stamp.keywords}
              message={stamp.message}
            />
          </div>
          <div className="mt-auto px-6.75 pt-6">
            <Button size="l" onClick={handleConfirm}>
              {SEND_STAMP_MESSAGES.confirm}
            </Button>
          </div>
        </>
      )}
    </main>
  );
};

export default SendCompleteScreen;
