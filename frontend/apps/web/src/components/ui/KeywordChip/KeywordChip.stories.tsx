import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import KeywordChip from "./KeywordChip";

const meta = {
  title: "ui/KeywordChip",
  component: KeywordChip,
  args: { label: "다정해요", selected: false, onToggle: () => {} },
} satisfies Meta<typeof KeywordChip>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Selected: Story = { args: { selected: true } };
