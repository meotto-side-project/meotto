import { type ComponentProps, useId } from "react";

import cn from "@/lib/helpers/cn";

import SettingRow from "../SettingRow/SettingRow";

interface SettingToggleRowProps extends Omit<
  ComponentProps<"div">,
  "children" | "onChange"
> {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (checked: boolean) => void;
}

const SettingToggleRow = ({
  label,
  checked,
  disabled = false,
  onCheckedChange,
  ...props
}: SettingToggleRowProps) => {
  const labelId = useId();

  return (
    <SettingRow label={label} labelId={labelId} {...props}>
      {/* disabled 속성은 요청 중 포커스를 잃게 하므로 aria-disabled로 막는다. */}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-disabled={disabled || undefined}
        onClick={() => {
          if (disabled) return;
          onCheckedChange(!checked);
        }}
        className={cn(
          "flex h-7 w-17 shrink-0 items-center rounded-md p-0.5 transition-colors aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
          checked ? "bg-gray-800" : "bg-gray-200",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "h-6 w-9 rounded-md bg-white transition-transform",
            checked && "translate-x-7",
          )}
        />
      </button>
    </SettingRow>
  );
};

export default SettingToggleRow;
