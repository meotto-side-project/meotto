import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import FriendsTabScreen from "./FriendsTabScreen";

const meta = {
  title: "features/friends/FriendsTabScreen",
  component: FriendsTabScreen,
  parameters: { layout: "fullscreen" },
  args: {
    onSearchClick: () => {},
    onAddFriendClick: () => {},
    onTabSelect: () => {},
  },
} satisfies Meta<typeof FriendsTabScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithListSlot: Story = {
  args: {
    children: (
      <p className="text-body-m text-gray-500">
        친구 목록은 후속 Task에서 children으로 채운다.
      </p>
    ),
  },
};
