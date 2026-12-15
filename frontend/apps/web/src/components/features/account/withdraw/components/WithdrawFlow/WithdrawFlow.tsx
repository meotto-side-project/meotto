"use client";

import { useQueryClient } from "@tanstack/react-query";
import { type ComponentProps, useState } from "react";

import Button from "@/components/ui/Button/Button";
import Toast from "@/components/ui/Toast/Toast";
import { useToast } from "@/components/ui/Toast/useToast";
import { isSessionEnded } from "@/lib/api/ApiError";
import { notifyNativeLogout } from "@/lib/bridge/notifyNativeLogout";
import cn from "@/lib/helpers/cn";

import { WITHDRAW_MESSAGES } from "../../constants/messages";
import { useWithdrawMutation } from "../../queries/useWithdrawMutation";
import WithdrawDialog from "../WithdrawDialog/WithdrawDialog";
import WithdrawDoneDialog from "../WithdrawDoneDialog/WithdrawDoneDialog";

type WithdrawStep = "idle" | "confirm" | "done";

interface WithdrawFlowProps extends Omit<
  ComponentProps<"button">,
  "type" | "onClick" | "children"
> {
  /**
   * 주면 완료 팝업을 직접 그리지 않고 이 콜백만 부른다. 트리거가 시트 안에 있어
   * 시트가 닫히면 함께 사라지는 경우, 부모가 시트 바깥에 WithdrawDoneDialog를 그리게 한다.
   */
  onWithdrawn?: () => void;
}

const WithdrawFlow = ({
  onWithdrawn,
  className,
  ...props
}: WithdrawFlowProps) => {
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
        if (onWithdrawn) {
          setStep("idle");
          onWithdrawn();
          return;
        }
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

  return (
    <>
      {/* Figma 11/02: 로그아웃(LogoutButton)과 같은 회색 둥근 버튼에 글자만 빨간색이다. */}
      <Button
        variant="destructive"
        size="m"
        onClick={() => setStep("confirm")}
        className={cn("h-14.25", className)}
        {...props}
      >
        {WITHDRAW_MESSAGES.trigger}
      </Button>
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
      {step === "done" && <WithdrawDoneDialog />}
      <Toast message={message} />
    </>
  );
};

export default WithdrawFlow;
