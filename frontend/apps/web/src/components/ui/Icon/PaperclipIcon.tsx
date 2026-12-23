import { type ComponentProps } from "react";

type IconProps = ComponentProps<"svg">;

const PaperclipIcon = ({ ...props }: IconProps) => {
  return (
    <svg
      width={12}
      height={31}
      viewBox="0 0 12 31"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M8.5 9V24.5a3 3 0 0 1-6 0V5a4 4 0 0 1 8 0V23" />
    </svg>
  );
};

export default PaperclipIcon;
