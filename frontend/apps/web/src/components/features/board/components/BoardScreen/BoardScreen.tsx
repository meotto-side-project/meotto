"use client";

import Image from "next/image";
import { type ComponentProps, type ReactNode, useState } from "react";

import Button from "@/components/ui/Button/Button";

import { BOARD_MESSAGES } from "../../constants/messages";
import { useBoardStampsQuery } from "../../queries/useBoardStampsQuery";
import { getBoardPageCount } from "../../utils/boardPage";
import BoardShell from "../BoardShell/BoardShell";
import BoardStampCarousel from "../BoardStampCarousel/BoardStampCarousel";
import BoardStampDetailCard from "../BoardStampDetailCard/BoardStampDetailCard";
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
  const [selectedStampId, setSelectedStampId] = useState<number | null>(null);

  const handleStampSelect = (stampId: number) => {
    setSelectedStampId((current) => (current === stampId ? null : stampId));
  };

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
          selectedStampId={selectedStampId}
          onStampSelect={handleStampSelect}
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
        className="relative mx-6.75 mt-4 flex min-h-16.25 items-center overflow-hidden rounded-sm bg-white px-6 py-3"
      >
        {renderTotal()}
        <Image
          src="/images/board/tomato-lid.svg"
          alt=""
          width={119}
          height={153}
          aria-hidden="true"
          className="pointer-events-none absolute -top-10.5 left-[67.5%] h-auto w-[34.1%]"
        />
      </section>
      <div className="mx-6.75 mt-4">{stampGrid ?? renderStampGrid()}</div>
      {selectedStampId !== null && (
        <BoardStampDetailCard
          key={selectedStampId}
          stampId={selectedStampId}
          className="mx-6.75 mt-4 w-auto"
        />
      )}
      {children}
    </BoardShell>
  );
};

export default BoardScreen;
