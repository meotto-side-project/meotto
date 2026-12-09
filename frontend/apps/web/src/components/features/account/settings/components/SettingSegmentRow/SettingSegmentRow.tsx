import { type ComponentProps, type KeyboardEvent, useId, useRef } from "react";

import cn from "@/lib/helpers/cn";

import SettingRow from "../SettingRow/SettingRow";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SettingSegmentRowProps<T extends string> extends Omit<
  ComponentProps<"div">,
  "children" | "onChange"
> {
  label: string;
  options: readonly SegmentOption<T>[];
  value: T;
  disabled?: boolean;
  onValueChange: (value: T) => void;
}

const NEXT_KEYS = new Set(["ArrowRight", "ArrowDown"]);
const PREV_KEYS = new Set(["ArrowLeft", "ArrowUp"]);

const SettingSegmentRow = <T extends string>({
  label,
  options,
  value,
  disabled = false,
  onValueChange,
  ...props
}: SettingSegmentRowProps<T>) => {
  const labelId = useId();
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (next: T) => {
    if (disabled || next === value) return;
    onValueChange(next);
  };

  // WAI-ARIA radio group 패턴: 방향키로 이웃 항목에 포커스를 옮기며 선택한다.
  const handleKeyDown = (event: KeyboardEvent, index: number) => {
    const step = NEXT_KEYS.has(event.key)
      ? 1
      : PREV_KEYS.has(event.key)
        ? -1
        : 0;
    if (step === 0) return;
    event.preventDefault();
    if (disabled) return;

    const nextIndex = (index + step + options.length) % options.length;
    optionRefs.current[nextIndex]?.focus();
    select(options[nextIndex].value);
  };

  return (
    <SettingRow label={label} labelId={labelId} {...props}>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-disabled={disabled || undefined}
        className="flex shrink-0 gap-1.25 aria-disabled:opacity-50"
      >
        {options.map((option, index) => {
          const checked = option.value === value;

          return (
            <button
              key={option.value}
              ref={(element) => {
                optionRefs.current[index] = element;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-disabled={disabled || undefined}
              tabIndex={checked ? 0 : -1}
              onClick={() => select(option.value)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "h-7.5 rounded-md px-2.5 text-label font-medium transition-colors aria-disabled:cursor-not-allowed",
                checked ? "bg-gray-800 text-white" : "bg-white text-gray-900",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </SettingRow>
  );
};

export default SettingSegmentRow;
