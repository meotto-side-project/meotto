import { type ComponentProps } from "react";

import PaperclipIcon from "@/components/ui/Icon/PaperclipIcon";
import cn from "@/lib/helpers/cn";

interface NewBadgeProps extends ComponentProps<"span"> {
  count: number;
}

const NewBadge = ({ count, className, ...props }: NewBadgeProps) => {
  return (
    <span
      className={cn("relative inline-block rotate-18", className)}
      {...props}
    >
      <span className="flex h-18 w-27.5 items-center justify-center gap-1.75 rounded-sm bg-sky pt-1.5 text-body-l text-white shadow-modal">
        <span>New</span>
        <span className="rounded-sm bg-gray-800 p-1.75 text-h2 font-medium text-gray-50">
          {count}
        </span>
      </span>
      <PaperclipIcon className="absolute -top-4 right-4 rotate-12 text-gray-300" />
    </span>
  );
};

export default NewBadge;
