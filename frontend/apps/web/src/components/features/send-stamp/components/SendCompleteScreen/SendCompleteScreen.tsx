"use client";

import { useRouter } from "next/navigation";
import { type ComponentProps, useEffect, useRef } from "react";

import Button from "@/components/ui/Button/Button";
import LetterCard from "@/components/ui/LetterCard/LetterCard";
import cn from "@/lib/helpers/cn";

import { SEND_STAMP_MESSAGES } from "../../constants/messages";
import { useSentStampConfirmed } from "../../hooks/useSentStampConfirmed";
import { useSentStampQuery } from "../../queries/useSentStampQuery";
import type { StampSender } from "../../schemas/sentStamp";
import { markSentStampConfirmed } from "../../utils/sentStampStorage";

interface SendCompleteScreenProps extends Omit<
  ComponentProps<"main">,
  "children"
> {
  stampId: string;
  sender: StampSender;
  homePath: string;
}

const parseStampId = (value: string) => {
  const id = /^[1-9]\d*$/.test(value) ? Number(value) : null;
  return Number.isSafeInteger(id) ? id : null;
};

// 뒤로가기를 막으려고 한 번 더 쌓은 history 항목에 붙이는 표시.
const HISTORY_GUARD_KEY = "meottoSendCompleteGuard";

const isOnHistoryGuard = () =>
  (window.history.state as Record<string, unknown> | null)?.[
    HISTORY_GUARD_KEY
  ] === true;

const SendCompleteScreen = ({
  stampId,
  sender,
  homePath,
  className,
  ...props
}: SendCompleteScreenProps) => {
  const router = useRouter();
  const id = parseStampId(stampId);
  const confirmed = useSentStampConfirmed(id);
  const sentStamp = useSentStampQuery({
    id,
    sender,
    enabled: confirmed === false,
  });
  // 남아 있던 null은 다시 조회한 결과가 나온 뒤에 판단한다.
  const isMissing =
    sentStamp.isSuccess && sentStamp.data === null && !sentStamp.isFetching;
  const shouldLeave = id === null || confirmed === true || isMissing;
  const stamp = shouldLeave ? null : sentStamp.data;
  const shownStampId = stamp ? id : null;
  // 다시 시도하면 쿼리가 pending으로 돌아간다. 실패 안내와 `확인`이 사라지지 않게 결과가 나올 때까지 유지한다.
  const isLoadFailed =
    sentStamp.isError || (sentStamp.isPending && sentStamp.isFetchedAfterMount);
  // 확인으로 시작한 뒤로 이동이 popstate로 끝나기 전에 다시 눌러 한 칸 더 뒤로 가지 않게 막는다.
  const backPendingRef = useRef(false);

  useEffect(() => {
    if (shouldLeave) {
      router.replace(homePath);
    }
  }, [shouldLeave, homePath, router]);

  // 브라우저와 안드로이드 웹뷰의 뒤로가기가 작성 화면으로 돌아가지 않도록 같은 주소를 표시와 함께
  // 한 번 더 쌓고, 뒤로가기로 표시 없는 항목에 도착하면(popstate) 홈으로 보낸다.
  // 이미 표시 항목 위에 있으면(개발 모드 이중 실행, 새로고침) 다시 쌓지 않는다.
  useEffect(() => {
    if (shownStampId === null) {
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
      markSentStampConfirmed(shownStampId);
      router.replace(homePath);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [shownStampId, homePath, router]);

  // 표시 항목 위에서 바로 홈으로 replace하면 [완료, 홈]이 남아 홈의 첫 뒤로가기가 완료 화면을 거쳐
  // 다시 홈으로 와서 아무 일 없는 것처럼 보인다. 뒤로가기와 같은 길(표시 항목을 빼고 popstate에서
  // 완료 항목을 홈으로 replace)로 보내 완료 화면이 history에 남지 않게 한다.
  const handleConfirm = () => {
    if (backPendingRef.current) {
      return;
    }
    if (isOnHistoryGuard()) {
      backPendingRef.current = true;
      window.history.back();
      return;
    }
    if (shownStampId !== null) {
      markSentStampConfirmed(shownStampId);
    }
    router.replace(homePath);
  };

  const renderContent = () => {
    if (shouldLeave) {
      return null;
    }

    if (stamp) {
      return (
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
      );
    }

    if (isLoadFailed) {
      return (
        <>
          <div className="mt-16 flex flex-col items-center gap-6 px-6.75">
            <p role="alert" className="text-body-m text-black">
              {SEND_STAMP_MESSAGES.sentStampLoadFailed}
            </p>
            <Button
              size="m"
              variant="secondary"
              disabled={sentStamp.isFetching}
              onClick={() => void sentStamp.refetch()}
            >
              {SEND_STAMP_MESSAGES.retry}
            </Button>
          </div>
          <div className="mt-auto px-6.75 pt-6">
            {/* 편지를 보지 못했으므로 확인함으로 남기지 않아 다시 열 수 있게 한다. */}
            <Button size="l" onClick={() => router.replace(homePath)}>
              {SEND_STAMP_MESSAGES.confirm}
            </Button>
          </div>
        </>
      );
    }

    return (
      <p role="status" className="mt-16 text-center text-body-m text-gray-700">
        {SEND_STAMP_MESSAGES.loading}
      </p>
    );
  };

  return (
    <main
      className={cn(
        "flex min-h-dvh flex-col bg-linear-to-b from-sky to-white/0 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),2rem)]",
        className,
      )}
      {...props}
    >
      {renderContent()}
    </main>
  );
};

export default SendCompleteScreen;
