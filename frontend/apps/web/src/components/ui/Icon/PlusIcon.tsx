import { type ComponentProps } from "react";

type IconProps = ComponentProps<"svg">;

const PlusIcon = ({ ...props }: IconProps) => {
  return (
    <svg
      width={36}
      height={36}
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M18 5V31M5 18H31" />
    </svg>
  );
};

export default PlusIcon;
