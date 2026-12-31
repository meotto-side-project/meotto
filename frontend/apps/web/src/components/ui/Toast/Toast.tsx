import { type ComponentProps } from "react";

import cn from "@/lib/helpers/cn";

export type ToastVariant = "error" | "info";

const VARIANT_CLASSNAME: Record<ToastVariant, string> = {
  error: "bg-danger",
  info: "bg-gray-500",
};

interface ToastProps extends Omit<ComponentProps<"div">, "children"> {
  message: string | null;
  variant?: ToastVariant;
}

const Toast = ({
  message,
  variant = "error",
  className,
  ...props
}: ToastProps) => {
  return (
    <div
      role="status"
      className={cn(
        "pointer-events-none fixed inset-x-6.75 top-[calc(max(env(safe-area-inset-top),1rem)+var(--spacing)*13.5)] flex justify-center",
        className,
      )}
      {...props}
    >
      {message && (
        <p
          className={cn(
            "rounded-md px-6 py-3 text-center text-body-s font-medium text-white shadow-modal",
            VARIANT_CLASSNAME[variant],
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
};

export default Toast;
