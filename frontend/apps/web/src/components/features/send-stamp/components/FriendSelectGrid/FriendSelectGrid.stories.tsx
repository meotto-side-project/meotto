import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import FriendSelectGrid from "./FriendSelectGrid";

const friends = [
  { id: 1, nickname: "Jimini", handle: null, profileImageUrl: null },
  { id: 2, nickname: "김지운", handle: null, profileImageUrl: null },
  { id: 3, nickname: "이수아", handle: null, profileImageUrl: null },
  { id: 4, nickname: "지민", handle: null, profileImageUrl: null },
];

const meta = {
  title: "features/send-stamp/FriendSelectGrid",
  component: FriendSelectGrid,
  args: { friends, selectedId: null, onSelect: () => {} },
  decorators: [
    (Story) => (
      <div className="w-85">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FriendSelectGrid>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Selected: Story = {
  args: { selectedId: 1 },
};
