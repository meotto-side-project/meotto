import { type ComponentProps } from "react";

import PaperclipIcon from "@/components/ui/Icon/PaperclipIcon";
import cn from "@/lib/helpers/cn";

interface ClipBadgeProps extends ComponentProps<"div"> {
  label: string;
  count: number;
}

const ClipBadge = ({ label, count, className, ...props }: ClipBadgeProps) => {
  return (
    <div className={cn("relative inline-flex pt-3", className)} {...props}>
      <div className="flex items-center gap-1.25 rounded-sm bg-white px-3.75 pt-3.75 pb-2.5">
        <span className="text-button-m font-medium text-logo-red">{label}</span>
        <span className="flex size-7.75 items-center justify-center rounded-md bg-logo-red text-h3 leading-none font-medium text-gray-50">
          {count}
        </span>
      </div>
      <PaperclipIcon className="absolute top-0 left-19 rotate-28 text-gray-300" />
    </div>
  );
};

export default ClipBadge;
