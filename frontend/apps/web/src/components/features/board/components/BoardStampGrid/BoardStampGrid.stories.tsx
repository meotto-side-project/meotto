import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { type BoardStamp } from "../../schemas/board";
import BoardStampGrid from "./BoardStampGrid";

const stampOf = (id: number, read: boolean): BoardStamp => ({
  id,
  senderNickname: null,
  read,
  createdAt: "2026-09-01T00:00:00",
});

const meta = {
  title: "features/board/BoardStampGrid",
  component: BoardStampGrid,
  args: { label: "토마토 상자 1번째 판", stamps: [] },
  decorators: [
    (Story) => (
      <div className="w-87">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BoardStampGrid>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Mixed: Story = {
  args: {
    stamps: [
      ...Array.from({ length: 12 }, (_, i) => stampOf(i + 1, true)),
      ...Array.from({ length: 3 }, (_, i) => stampOf(i + 13, false)),
    ],
  },
};

export const Full: Story = {
  args: {
    stamps: Array.from({ length: 20 }, (_, i) => stampOf(i + 1, i < 17)),
  },
};
