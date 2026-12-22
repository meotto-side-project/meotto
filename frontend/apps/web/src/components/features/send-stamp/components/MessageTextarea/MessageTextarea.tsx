"use client";

import { type ComponentProps, useId } from "react";

import cn from "@/lib/helpers/cn";

interface MessageTextareaProps extends Omit<
  ComponentProps<"textarea">,
  "value" | "onChange" | "maxLength"
> {
  label: string;
  value: string;
  maxLength: number;
  onValueChange: (value: string) => void;
}

const MessageTextarea = ({
  label,
  value,
  maxLength,
  onValueChange,
  id,
  className,
  ...props
}: MessageTextareaProps) => {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const counterId = `${textareaId}-counter`;

  return (
    <div className={cn("flex flex-col gap-5", className)}>
      <label
        htmlFor={textareaId}
        className="text-label leading-7.5 text-gray-800/30"
      >
        {label}
      </label>
      <div className="flex flex-col gap-3">
        <textarea
          rows={6}
          {...props}
          id={textareaId}
          value={value}
          maxLength={maxLength}
          aria-describedby={counterId}
          onChange={(event) =>
            onValueChange(event.target.value.slice(0, maxLength))
          }
          className="h-54 w-full resize-none bg-[linear-gradient(to_bottom,transparent_29px,var(--color-gray-200)_29px,var(--color-gray-200)_30px,transparent_30px)] bg-size-[100%_36px] bg-local text-body-s leading-9 text-gray-800 outline-none"
        />
        <p
          id={counterId}
          className="text-right text-caption leading-7.5 text-gray-800"
        >
          {value.length}/{maxLength}
        </p>
      </div>
    </div>
  );
};

export default MessageTextarea;
