"use client";

import { type ComponentProps } from "react";

import Button from "@/components/ui/Button/Button";
import { useEndSession } from "@/lib/auth/sessionEndContext";
import cn from "@/lib/helpers/cn";

import { useLogoutMutation } from "../../queries/useLogoutMutation";

type LogoutButtonProps = Omit<
  ComponentProps<"button">,
  "children" | "onClick" | "disabled" | "type"
>;

const LogoutButton = ({ className, ...props }: LogoutButtonProps) => {
  const endSession = useEndSession();
  const { mutate, isPending } = useLogoutMutation();

  return (
    <Button
      variant="secondary"
      size="m"
      disabled={isPending}
      onClick={() => mutate(undefined, { onSuccess: endSession })}
      className={cn("h-14.25", className)}
      {...props}
    >
      로그아웃
    </Button>
  );
};

export default LogoutButton;
