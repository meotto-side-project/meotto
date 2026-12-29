import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { domAnimation, LazyMotion } from "motion/react";
import { useState } from "react";

import { LONG_PRESS_DURATION_MS } from "../../constants/compose";
import { SEND_STAMP_MESSAGES } from "../../constants/messages";
import LongPressStampButton from "./LongPressStampButton";

const meta = {
  title: "features/send-stamp/LongPressStampButton",
  component: LongPressStampButton,
  args: {
    label: SEND_STAMP_MESSAGES.stampButton,
    hint: SEND_STAMP_MESSAGES.stampHint,
    durationMs: LONG_PRESS_DURATION_MS,
    disabled: false,
    onComplete: () => {},
    stamped: false,
    stampedLabel: SEND_STAMP_MESSAGES.sendButton,
    stampedNotice: SEND_STAMP_MESSAGES.stamped,
    sendDisabled: false,
    onSend: () => {},
  },
  // 화면에서는 MessageComposeScreen이 LazyMotion으로 감싸므로 스토리에서도 같이 감싼다.
  decorators: [
    (Story) => (
      <LazyMotion features={domAnimation}>
        <div className="flex h-40 flex-col px-6.75">
          <Story />
        </div>
      </LazyMotion>
    ),
  ],
} satisfies Meta<typeof LongPressStampButton>;

export default meta;

type Story = StoryObj<typeof meta>;

// 1초 누르면 게이지가 차고 편지 보내기로 바뀐다. 다시 누르면 처음으로 돌아간다.
export const Default: Story = {
  render: function Render(args) {
    const [stamped, setStamped] = useState(false);
    return (
      <LongPressStampButton
        {...args}
        stamped={stamped}
        onComplete={() => setStamped(true)}
        onSend={() => setStamped(false)}
      />
    );
  },
};

// 키워드도 메시지도 없을 때.
export const Disabled: Story = {
  args: { disabled: true },
};

export const Stamped: Story = {
  args: { stamped: true },
};

export const Sending: Story = {
  args: { stamped: true, sendDisabled: true },
};
