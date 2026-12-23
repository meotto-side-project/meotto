import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import NewBadge from "@/components/ui/NewBadge/NewBadge";

import Envelope from "./Envelope";

const meta = {
  title: "ui/Envelope",
  component: Envelope,
  args: { "aria-label": "새 편지 열기", badge: <NewBadge count={3} /> },
} satisfies Meta<typeof Envelope>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
