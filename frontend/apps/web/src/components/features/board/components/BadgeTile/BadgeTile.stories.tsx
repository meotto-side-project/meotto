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
      acquired: false,
    },
  },
};
