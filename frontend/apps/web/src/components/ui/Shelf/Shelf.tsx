import Image from "next/image";
import { type ComponentProps } from "react";

import TomatoSymbol from "@/components/ui/TomatoSymbol/TomatoSymbol";
import cn from "@/lib/helpers/cn";

export interface ShelfItem {
  id: number;
  name: string | null;
}

interface ShelfProps extends Omit<ComponentProps<"div">, "children"> {
  items: ShelfItem[];
  listLabel?: string;
}

const Screw = () => (
  <span aria-hidden="true" className="size-1.5 rounded-full bg-gray-500" />
);

const Shelf = ({ items, listLabel, className, ...props }: ShelfProps) => {
  const hasItems = items.length > 0;

  return (
    <div className={cn("relative isolate w-full", className)} {...props}>
      {hasItems && (
        <ul
          aria-label={listLabel}
          className="relative mx-auto flex h-23.25 w-70.5 items-start justify-start gap-1.5"
        >
          {items.map(({ id, name }) => (
            <li key={id} className="flex w-22.5 flex-col items-center">
              <TomatoSymbol
                title={name ? `${name}의 토마토` : "토마토"}
                className="relative z-10 w-22.5"
              />
              {name && (
                <span className="relative z-30 -mt-1.5 rounded-sm bg-white/70 px-1 text-caption text-gray-800">
                  {name}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <div
        aria-hidden="true"
        className={cn("relative", hasItems && "-mt-12.25")}
      >
        <Image
          src="/images/shelf/shelf-back.svg"
          width={349}
          height={12}
          alt=""
          className="block h-3 w-full"
        />
        <div className="relative z-20 flex h-12.25 flex-col justify-center gap-1.25 bg-beige px-3.75">
          <div className="absolute inset-x-0 top-4 h-4.5 border-y border-gray-300" />
          <div className="relative flex justify-between">
            <Screw />
            <Screw />
          </div>
          <div className="relative flex justify-between">
            <Screw />
            <Screw />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Shelf;
