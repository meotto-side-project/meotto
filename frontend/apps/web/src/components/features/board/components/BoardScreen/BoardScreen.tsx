"use client";

import { type ComponentProps, type ReactNode } from "react";

import Button from "@/components/ui/Button/Button";
import TomatoSymbol from "@/components/ui/TomatoSymbol/TomatoSymbol";

import { BOARD_MESSAGES } from "../../constants/messages";
import { useBoardStampsQuery } from "../../queries/useBoardStampsQuery";
import { getBoardPageCount } from "../../utils/boardPage";
import BoardShell from "../BoardShell/BoardShell";
import BoardStampCarousel from "../BoardStampCarousel/BoardStampCarousel";
import BoardStampGrid from "../BoardStampGrid/BoardStampGrid";

interface BoardScreenProps {
  notice?: ReactNode;
  stampGrid?: ReactNode;
  children?: ReactNode;
  onMenuClick: () => void;
  onTabSelect: ComponentProps<typeof BoardShell>["onTabSelect"];
}

const BoardScreen = ({
  notice,
  stampGrid,
  children,
  onMenuClick,
  onTabSelect,
}: BoardScreenProps) => {
  const stamps = useBoardStampsQuery();

  const renderTotal = () => {
    if (stamps.isPending) {
      return (
        <p role="status" className="text-body-m text-gray-500">
          {BOARD_MESSAGES.loading}
        </p>
      );
    }

    if (stamps.isError) {
      return (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-body-m text-gray-500">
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
      );
    }

    return (
      <p className="flex items-center gap-2 text-body-m font-medium text-gray-800">
        {BOARD_MESSAGES.totalLabel}
        <span className="rounded-md bg-logo-red/10 px-2.5 text-h3 leading-none text-logo-red">
          {BOARD_MESSAGES.totalCount(stamps.data.totalCount)}
        </span>
      </p>
    );
  };

  const renderStampGrid = () => {
    if (stamps.isSuccess) {
      return (
        <BoardStampCarousel
          pageCount={getBoardPageCount(stamps.data.totalCount)}
        />
      );
    }

    return (
      <BoardStampGrid
        stamps={[]}
        label={BOARD_MESSAGES.boxLabel(1)}
        aria-busy={stamps.isPending}
      />
    );
  };

  return (
    <BoardShell
      notice={notice}
      onMenuClick={onMenuClick}
      onTabSelect={onTabSelect}
    >
      <section
        aria-label={BOARD_MESSAGES.totalLabel}
        className="relative mx-6.75 mt-4 overflow-hidden rounded-sm bg-white px-5 py-5"
      >
        {renderTotal()}
        <TomatoSymbol
          aria-hidden="true"
          className="pointer-events-none absolute right-2 -bottom-3 w-16"
        />
      </section>
      <div className="mx-6.75 mt-4">{stampGrid ?? renderStampGrid()}</div>
      {children}
    </BoardShell>
  );
};

export default BoardScreen;
