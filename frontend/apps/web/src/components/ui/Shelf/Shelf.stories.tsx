import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Shelf from "./Shelf";

const meta = {
  title: "ui/Shelf",
  component: Shelf,
  args: { items: [] },
} satisfies Meta<typeof Shelf>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Full: Story = {
  args: {
    items: [
      { id: 1, name: "Minjun" },
      { id: 2, name: "Minjun" },
      { id: 3, name: "Minjun" },
    ],
  },
};

export const WithoutName: Story = {
  args: {
    items: [
      { id: 1, name: null },
      { id: 2, name: "Minjun" },
    ],
  },
};
