import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import BadgeTile from "./BadgeTile";

const meta = {
  title: "features/board/BadgeTile",
  component: BadgeTile,
  decorators: [
    (Story) => (
      <div className="w-27">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BadgeTile>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Acquired: Story = {
  args: {
    badge: {
      badgeType: "KETCHUP",
      name: "케찹",
      image: "/images/badges/ketchup.svg",
      acquiredReason: "친구를 1명 추가해서 받은 케찹 배지",
      lockedReason: "친구를 1명 추가하면 받을 수 있어요",
      acquired: true,
    },
  },
};

export const Locked: Story = {
  args: {
    badge: {
      badgeType: "PIZZA",
      name: "피자",
      image: "/images/badges/pizza.svg",
      acquiredReason: "토마토를 20번 주고받아서 받은 피자 배지",
      lockedReason: "토마토를 20번 주고받으면 받을 수 있어요",
      acquired: false,
    },
  },
};
