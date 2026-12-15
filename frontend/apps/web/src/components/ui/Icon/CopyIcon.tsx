import { type ComponentProps } from "react";

type IconProps = ComponentProps<"svg">;

const CopyIcon = ({ ...props }: IconProps) => {
  return (
    <svg
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M10 8H18C19.1 8 20 8.9 20 10V18C20 19.1 19.1 20 18 20H10C8.9 20 8 19.1 8 18V10C8 8.9 8.9 8 10 8ZM16 8V6C16 4.9 15.1 4 14 4H6C4.9 4 4 4.9 4 6V14C4 15.1 4.9 16 6 16H8" />
    </svg>
  );
};

export default CopyIcon;
