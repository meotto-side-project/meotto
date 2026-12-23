import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import NewBadge from "./NewBadge";

const meta = {
  title: "ui/NewBadge",
  component: NewBadge,
  args: { count: 3 },
} satisfies Meta<typeof NewBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
