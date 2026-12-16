import { type ComponentProps } from "react";

import cn from "@/lib/helpers/cn";

interface KeywordChipProps extends Omit<
  ComponentProps<"button">,
  "children" | "onClick" | "aria-pressed"
> {
  label: string;
  selected: boolean;
  onToggle: () => void;
}

const KeywordChip = ({
  label,
  selected,
  onToggle,
  type = "button",
  className,
  ...props
}: KeywordChipProps) => {
  return (
    <button
      type={type}
      aria-pressed={selected}
      onClick={onToggle}
      className={cn(
        "h-9 shrink-0 rounded-full px-3.25 text-label leading-5 font-medium whitespace-nowrap",
        selected ? "bg-gray-800 text-white" : "bg-gray-50 text-gray-500",
        className,
      )}
      {...props}
    >
      {label}
    </button>
  );
};

export default KeywordChip;
