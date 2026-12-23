import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { domAnimation, LazyMotion } from "motion/react";
import { useState } from "react";

import Button from "@/components/ui/Button/Button";

import { SEND_STAMP_MESSAGES } from "../../constants/messages";
import StampOverlay from "./StampOverlay";

const meta = {
  title: "features/send-stamp/StampOverlay",
  component: StampOverlay,
  args: { title: SEND_STAMP_MESSAGES.stampTitle },
  decorators: [
    (Story) => (
      <LazyMotion features={domAnimation}>
        <Story />
      </LazyMotion>
    ),
  ],
} satisfies Meta<typeof StampOverlay>;

export default meta;

type Story = StoryObj<typeof meta>;

// 버튼을 누를 때마다 도장을 다시 찍어 연출을 반복해서 본다.
export const Default: Story = {
  render: function Render(args) {
    const [count, setCount] = useState(1);
    return (
      <div className="flex flex-col gap-6 px-6.75">
        <div className="relative h-72">
          <StampOverlay key={count} {...args} />
        </div>
        <Button size="m" onClick={() => setCount((value) => value + 1)}>
          다시 찍기
        </Button>
      </div>
    );
  },
};
