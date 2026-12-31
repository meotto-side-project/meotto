import Image from "next/image";
import { type ComponentProps } from "react";

import cn from "@/lib/helpers/cn";

import { BOARD_PAGE_SIZE } from "../../constants/board";
import { type BoardStamp } from "../../schemas/board";
import BoardStampCell from "../BoardStampCell/BoardStampCell";

interface BoardStampGridProps extends ComponentProps<"div"> {
  stamps: readonly BoardStamp[];
  label: string;
  selectedStampId?: number | null;
  onStampSelect?: (stampId: number) => void;
}

const CELL_INDEXES = Array.from({ length: BOARD_PAGE_SIZE }, (_, i) => i);

const BoardStampGrid = ({
  stamps,
  label,
  selectedStampId = null,
  onStampSelect,
  className,
  ...props
}: BoardStampGridProps) => {
  return (
    <div className={cn("relative w-full", className)} {...props}>
      <Image
        src="/images/board/box.webp"
        width={1044}
        height={795}
        sizes="348px"
        alt=""
        aria-hidden="true"
        className="h-auto w-full"
      />
      <ul
        aria-label={label}
        className="absolute top-[9.43%] left-[5.46%] grid h-[81.5%] w-[89.08%] grid-cols-5 grid-rows-4 gap-x-[1.61%] gap-y-[3.7%]"
      >
        {CELL_INDEXES.map((index) => (
          <BoardStampCell
            key={index}
            stamp={stamps[index]}
            selected={stamps[index]?.id === selectedStampId}
            dimmed={
              selectedStampId !== null && stamps[index]?.id !== selectedStampId
            }
            onStampSelect={onStampSelect}
          />
        ))}
      </ul>
    </div>
  );
};

export default BoardStampGrid;
