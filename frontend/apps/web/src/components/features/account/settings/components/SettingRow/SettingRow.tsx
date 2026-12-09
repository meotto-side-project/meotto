import { type ComponentProps, type ReactNode } from "react";

import cn from "@/lib/helpers/cn";

interface SettingRowProps extends Omit<ComponentProps<"div">, "children"> {
  label: string;
  labelId: string;
  children: ReactNode;
}

const SettingRow = ({
  label,
  labelId,
  children,
  className,
  ...props
}: SettingRowProps) => {
  return (
    <div
      className={cn(
        "flex h-15.5 items-center justify-between gap-3 rounded-md bg-gray-50 pr-5.5 pl-6.5",
        className,
      )}
      {...props}
    >
      <span id={labelId} className="text-title font-medium text-gray-900">
        {label}
      </span>
      {children}
    </div>
  );
};

export default SettingRow;
