"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { type ComponentProps, useState } from "react";

import Button from "@/components/ui/Button/Button";
import Toast from "@/components/ui/Toast/Toast";
import { useToast } from "@/components/ui/Toast/useToast";
import { isSessionEnded } from "@/lib/api/ApiError";
import { notifyNativeLogout } from "@/lib/bridge/notifyNativeLogout";
import cn from "@/lib/helpers/cn";

import { WITHDRAW_MESSAGES } from "../../constants/messages";
import { WITHDRAW_ROUTES } from "../../constants/routes";
import { useWithdrawMutation } from "../../queries/useWithdrawMutation";
import WithdrawDialog from "../WithdrawDialog/WithdrawDialog";

type WithdrawStep = "idle" | "confirm" | "done";

type WithdrawFlowProps = Omit<
  ComponentProps<"button">,
  "type" | "onClick" | "children"
>;

const WithdrawFlow = ({ className, ...props }: WithdrawFlowProps) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<WithdrawStep>("idle");
  const { message, showToast } = useToast();
  const { mutate, isPending } = useWithdrawMutation();

  const closeConfirm = () => {
    if (isPending) return;
    setStep("idle");
  };

  const submit = () => {
    if (isPending) return;
    mutate(undefined, {
      onSuccess: () => {
        notifyNativeLogout();
        queryClient.clear();
        setStep("done");
      },
      onError: (error) => {
        setStep("idle");
        // 세션 종료는 전역 처리가 로그인 화면으로 보내므로 재시도 안내를 띄우지 않는다.
        if (isSessionEnded(error)) return;
        showToast(WITHDRAW_MESSAGES.serverError);
      },
    });
  };

  const finish = () => {
    router.replace(WITHDRAW_ROUTES.login);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setStep("confirm")}
        className={cn("text-button-m font-medium text-danger", className)}
        {...props}
      >
        {WITHDRAW_MESSAGES.trigger}
      </button>
      {step === "confirm" && (
        <WithdrawDialog
          title={WITHDRAW_MESSAGES.confirmTitle}
          description={WITHDRAW_MESSAGES.confirmDescription}
          aria-busy={isPending}
          onEscape={closeConfirm}
          actions={
            <>
              <Button
                variant="secondary"
                size="m"
                disabled={isPending}
                onClick={closeConfirm}
              >
                {WITHDRAW_MESSAGES.cancel}
              </Button>
              <Button
                variant="destructive"
                size="m"
                disabled={isPending}
                onClick={submit}
              >
                {WITHDRAW_MESSAGES.submit}
              </Button>
            </>
          }
        />
      )}
      {step === "done" && (
        <WithdrawDialog
          title={WITHDRAW_MESSAGES.doneTitle}
          description={WITHDRAW_MESSAGES.doneDescription}
          actions={
            <Button variant="secondary" size="m" onClick={finish}>
              {WITHDRAW_MESSAGES.doneConfirm}
            </Button>
          }
        />
      )}
      <Toast message={message} />
    </>
  );
};

export default WithdrawFlow;
