"use client";

import { useRouter } from "next/navigation";

import Button from "@/components/ui/Button/Button";

import { WITHDRAW_MESSAGES } from "../../constants/messages";
import { WITHDRAW_ROUTES } from "../../constants/routes";
import WithdrawDialog from "../WithdrawDialog/WithdrawDialog";

const WithdrawDoneDialog = () => {
  const router = useRouter();

  return (
    <WithdrawDialog
      title={WITHDRAW_MESSAGES.doneTitle}
      description={WITHDRAW_MESSAGES.doneDescription}
      actions={
        <Button
          variant="secondary"
          size="m"
          onClick={() => router.replace(WITHDRAW_ROUTES.login)}
        >
          {WITHDRAW_MESSAGES.doneConfirm}
        </Button>
      }
    />
  );
};

export default WithdrawDoneDialog;
