"use client";

import { type ComponentProps } from "react";

import Button from "@/components/ui/Button/Button";
import Toast from "@/components/ui/Toast/Toast";
import { useToast } from "@/components/ui/Toast/useToast";
import { isSessionEnded } from "@/lib/api/ApiError";
import { useEndSession } from "@/lib/auth/sessionEndContext";
import cn from "@/lib/helpers/cn";

import { ACCOUNT_MESSAGES } from "../../constants/messages";
import { useLogoutMutation } from "../../queries/useLogoutMutation";

type LogoutButtonProps = Omit<
  ComponentProps<"button">,
  "children" | "onClick" | "disabled" | "type"
>;

const LogoutButton = ({ className, ...props }: LogoutButtonProps) => {
  const endSession = useEndSession();
  const { mutate, isPending } = useLogoutMutation();
  const { message, showToast } = useToast();

  const logout = () =>
    mutate(undefined, {
      onSuccess: endSession,
      onError: (error) => {
        if (!isSessionEnded(error)) showToast(ACCOUNT_MESSAGES.serverError);
      },
    });

  return (
    <>
      <Button
        variant="secondary"
        size="m"
        disabled={isPending}
        onClick={logout}
        className={cn("h-14.25", className)}
        {...props}
      >
        로그아웃
      </Button>
      <Toast message={message} />
    </>
  );
};

export default LogoutButton;
