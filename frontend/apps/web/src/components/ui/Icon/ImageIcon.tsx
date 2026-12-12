import { type ComponentProps } from "react";

type IconProps = ComponentProps<"svg">;

const ImageIcon = ({ ...props }: IconProps) => {
  return (
    <svg
      width={50}
      height={50}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M5 3H19C20.1 3 21 3.9 21 5V19C21 20.1 20.1 21 19 21H5C3.9 21 3 20.1 3 19V5C3 3.9 3.9 3 5 3ZM8.5 10.5C9.33 10.5 10 9.83 10 9C10 8.17 9.33 7.5 8.5 7.5C7.67 7.5 7 8.17 7 9C7 9.83 7.67 10.5 8.5 10.5ZM6 18H18L14.5 12.5L11.5 16.5L9.5 14L6 18Z"
      />
    </svg>
  );
};

export default ImageIcon;
