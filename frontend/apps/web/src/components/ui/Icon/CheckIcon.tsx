import { type ComponentProps } from "react";

type IconProps = ComponentProps<"svg">;

const CheckIcon = ({ ...props }: IconProps) => {
  return (
    <svg
      width={36}
      height={36}
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M8 18.5L15 25.5L28 11" />
    </svg>
  );
};

export default CheckIcon;
