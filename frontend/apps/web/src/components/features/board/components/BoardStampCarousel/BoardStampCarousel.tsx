"use client";

import { type ComponentProps, type UIEvent, useState } from "react";

import Button from "@/components/ui/Button/Button";
import cn from "@/lib/helpers/cn";

import { BOARD_PRELOAD_RANGE } from "../../constants/board";
import { BOARD_MESSAGES } from "../../constants/messages";
import { useBoardStampsQuery } from "../../queries/useBoardStampsQuery";
import BoardStampGrid from "../BoardStampGrid/BoardStampGrid";

interface BoardStampSelection {
  selectedStampId?: number | null;
  onStampSelect?: (stampId: number) => void;
}

interface BoardStampCarouselProps
  extends ComponentProps<"div">, BoardStampSelection {
  pageCount: number;
}

interface BoardStampPaneProps extends BoardStampSelection {
  page: number;
}

const BoardStampPane = ({
  page,
  selectedStampId,
  onStampSelect,
}: BoardStampPaneProps) => {
  const stamps = useBoardStampsQuery(page);

  return (
    <>
      <BoardStampGrid
        stamps={stamps.data?.content ?? []}
        label={BOARD_MESSAGES.boxLabel(page + 1)}
        selectedStampId={selectedStampId}
        onStampSelect={onStampSelect}
      />
      {stamps.isPending && (
        <p role="status" className="mt-2 text-body-s text-gray-500">
          {BOARD_MESSAGES.loading}
        </p>
      )}
      {stamps.isError && (
        <div className="mt-2 flex flex-col items-start gap-3">
          <p role="alert" className="text-body-s text-gray-500">
            {BOARD_MESSAGES.loadFailed}
          </p>
          <Button
            size="m"
            variant="secondary"
            disabled={stamps.isFetching}
            onClick={() => void stamps.refetch()}
          >
            {BOARD_MESSAGES.retry}
          </Button>
        </div>
      )}
    </>
  );
};

const BoardStampCarousel = ({
  pageCount,
  selectedStampId,
  onStampSelect,
  className,
  ...props
}: BoardStampCarouselProps) => {
  const [currentPage, setCurrentPage] = useState(0);

  const activePage = Math.min(currentPage, pageCount - 1);

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const { scrollLeft, clientWidth } = event.currentTarget;
    if (clientWidth === 0) {
      return;
    }
    const page = Math.round(scrollLeft / clientWidth);
    setCurrentPage(Math.min(pageCount - 1, Math.max(0, page)));
  };

  return (
    <>
      {pageCount > 1 && (
        <div
          role="img"
          aria-label={BOARD_MESSAGES.slideLabel(activePage + 1, pageCount)}
          className="mb-3 flex items-center justify-center gap-2"
        >
          {Array.from({ length: pageCount }, (_, page) => (
            <span
              key={page}
              aria-hidden="true"
              data-current={page === activePage}
              className={cn(
                "size-2 rounded-lg bg-black",
                page === activePage ? "opacity-100" : "opacity-20",
              )}
            />
          ))}
        </div>
      )}
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={BOARD_MESSAGES.carouselLabel}
        tabIndex={0}
        onScroll={handleScroll}
        className={cn(
          "flex snap-x snap-mandatory overflow-x-auto rounded-sm [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-gray-800 [&::-webkit-scrollbar]:hidden",
          className,
        )}
        {...props}
      >
        {Array.from({ length: pageCount }, (_, page) => (
          <div
            key={page}
            role="group"
            aria-roledescription="slide"
            aria-label={BOARD_MESSAGES.slideLabel(page + 1, pageCount)}
            className="w-full shrink-0 snap-center"
          >
            {Math.abs(page - activePage) <= BOARD_PRELOAD_RANGE ? (
              <BoardStampPane
                page={page}
                selectedStampId={selectedStampId}
                onStampSelect={onStampSelect}
              />
            ) : (
              <BoardStampGrid
                stamps={[]}
                label={BOARD_MESSAGES.boxLabel(page + 1)}
                selectedStampId={selectedStampId}
              />
            )}
          </div>
        ))}
      </div>
    </>
  );
};

export default BoardStampCarousel;
