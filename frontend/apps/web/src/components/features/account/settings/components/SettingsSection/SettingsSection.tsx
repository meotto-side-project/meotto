import { type ComponentProps, type ReactNode, useId } from "react";

import cn from "@/lib/helpers/cn";

interface SettingsSectionProps extends Omit<
  ComponentProps<"section">,
  "title" | "children"
> {
  title: string;
  message?: ReactNode;
  children: ReactNode;
}

const SettingsSection = ({
  title,
  message,
  children,
  className,
  ...props
}: SettingsSectionProps) => {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn("flex flex-col gap-1.5", className)}
      {...props}
    >
      <h3
        id={titleId}
        className="px-3.25 text-title font-semibold text-gray-900"
      >
        {title}
      </h3>
      {children}
      {message}
    </section>
  );
};

export default SettingsSection;
