"use client";

import { type ComponentProps, useEffect, useRef } from "react";

import Button from "@/components/ui/Button/Button";
import TomatoSymbol from "@/components/ui/TomatoSymbol/TomatoSymbol";
import cn from "@/lib/helpers/cn";
import formatLetterDate from "@/lib/helpers/formatLetterDate";

import { BOARD_MESSAGES } from "../../constants/messages";
import { useBoardStampDetailQuery } from "../../queries/useBoardStampDetailQuery";
import { type BoardStampDetail } from "../../schemas/board";

interface BoardStampDetailCardProps extends ComponentProps<"section"> {
  stampId: number;
}

const MESSAGE_LINES =
  "w-full bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_calc(var(--letter-line)_-_1px),var(--color-gray-200)_calc(var(--letter-line)_-_1px),var(--color-gray-200)_var(--letter-line))] bg-local [--letter-line:2.25rem]";

const StampDetail = ({ detail }: { detail: BoardStampDetail }) => (
  <>
    <div className="flex flex-col items-center gap-5.5">
      <time className="text-caption text-gray-700">
        {formatLetterDate(detail.createdAt)}
      </time>
      <p className="flex items-center gap-1">
        <TomatoSymbol aria-hidden="true" className="h-5 w-5.5" />
        <span className="text-button-l font-medium text-logo-red">
          {BOARD_MESSAGES.detailFrom}
        </span>
        <span className="text-h3 font-medium text-black">
          {detail.senderNickname ?? BOARD_MESSAGES.anonymousSender}
        </span>
      </p>
    </div>
    {detail.keywords.length > 0 && (
      <ul className="flex flex-wrap justify-center gap-1.25">
        {detail.keywords.map((keyword) => (
          <li key={keyword}>
            <span className="flex h-9 items-center rounded-full bg-gray-50 px-3.25 text-label leading-5 font-medium whitespace-nowrap text-gray-800">
              {keyword}
            </span>
          </li>
        ))}
      </ul>
    )}
    {detail.message && (
      <p
        className={cn(
          MESSAGE_LINES,
          "text-body-s leading-(--letter-line) whitespace-pre-wrap text-gray-800",
        )}
      >
        {detail.message}
      </p>
    )}
  </>
);

const BoardStampDetailCard = ({
  stampId,
  className,
  ...props
}: BoardStampDetailCardProps) => {
  const detail = useBoardStampDetailQuery(stampId);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    sectionRef.current?.scrollIntoView?.({
      block: "nearest",
      behavior: "smooth",
    });
  }, []);

  const renderBody = () => {
    if (detail.isPending) {
      return (
        <p role="status" className="text-body-m text-gray-500">
          {BOARD_MESSAGES.detailLoading}
        </p>
      );
    }

    if (detail.isError) {
      return (
        <div className="flex flex-col items-center gap-3">
          <p role="alert" className="text-body-m text-gray-500">
            {BOARD_MESSAGES.detailLoadFailed}
          </p>
          <Button
            size="m"
            variant="secondary"
            disabled={detail.isFetching}
            onClick={() => void detail.refetch()}
          >
            {BOARD_MESSAGES.retry}
          </Button>
        </div>
      );
    }

    return <StampDetail detail={detail.data} />;
  };

  return (
    <section
      ref={sectionRef}
      aria-label={BOARD_MESSAGES.detailLabel}
      className={cn(
        "flex w-full flex-col items-center gap-7.5 rounded-sm bg-white px-7.75 py-11",
        className,
      )}
      {...props}
    >
      {renderBody()}
    </section>
  );
};

export default BoardStampDetailCard;
