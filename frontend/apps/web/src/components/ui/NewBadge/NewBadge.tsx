import Image from "next/image";
import { type ComponentProps } from "react";

import cn from "@/lib/helpers/cn";

interface NewBadgeProps extends ComponentProps<"span"> {
  count: number;
}

const NewBadge = ({ count, className, ...props }: NewBadgeProps) => {
  return (
    <span
      className={cn("relative inline-block rotate-[18.4deg]", className)}
      {...props}
    >
      <span className="flex h-18.25 w-27.75 items-center justify-center gap-1.75 rounded-sm bg-sky pt-1.75 text-button-l leading-none text-white shadow-[0.5px_0.5px_2px_rgb(0_0_0/0.1)]">
        <span>New</span>
        <span className="flex h-8 min-w-7.5 items-center justify-center rounded-sm bg-gray-800 px-1.75 text-[26px] leading-none font-medium text-gray-50">
          {count}
        </span>
      </span>
      <Image
        src="/images/envelope/clip.svg"
        width={24}
        height={52}
        alt=""
        aria-hidden="true"
        className="absolute -top-5 left-9.5 rotate-[10deg]"
      />
    </span>
  );
};

export default NewBadge;
