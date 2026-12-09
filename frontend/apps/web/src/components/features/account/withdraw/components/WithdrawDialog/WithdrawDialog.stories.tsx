import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Button from "@/components/ui/Button/Button";

import { WITHDRAW_MESSAGES } from "../../constants/messages";
import WithdrawDialog from "./WithdrawDialog";

const meta = {
  title: "features/account/withdraw/WithdrawDialog",
  component: WithdrawDialog,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof WithdrawDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Confirm: Story = {
  args: {
    title: WITHDRAW_MESSAGES.confirmTitle,
    description: WITHDRAW_MESSAGES.confirmDescription,
    actions: (
      <>
        <Button variant="secondary" size="m">
          {WITHDRAW_MESSAGES.cancel}
        </Button>
        <Button variant="destructive" size="m">
          {WITHDRAW_MESSAGES.submit}
        </Button>
      </>
    ),
  },
};

export const Done: Story = {
  args: {
    title: WITHDRAW_MESSAGES.doneTitle,
    description: WITHDRAW_MESSAGES.doneDescription,
    actions: (
      <Button variant="secondary" size="m">
        {WITHDRAW_MESSAGES.doneConfirm}
      </Button>
    ),
  },
};
