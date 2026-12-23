import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import ClipBadge from "./ClipBadge";

const meta = {
  title: "ui/ClipBadge",
  component: ClipBadge,
  args: { label: "나의 10월 토마토", count: 8 },
} satisfies Meta<typeof ClipBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Zero: Story = { args: { count: 0 } };
