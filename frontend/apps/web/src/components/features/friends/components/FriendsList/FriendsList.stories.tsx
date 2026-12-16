import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import FriendsList from "./FriendsList";

const meta = {
  title: "features/friends/FriendsList",
  component: FriendsList,
  args: {
    friends: [
      {
        id: 3,
        nickname: "이토마",
        handle: "tomato_lee",
        profileImageUrl: null,
      },
      { id: 2, nickname: "김지운", handle: "jiwoon", profileImageUrl: null },
    ],
  },
} satisfies Meta<typeof FriendsList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const LongName: Story = {
  args: {
    friends: [
      {
        id: 3,
        nickname: "이름이 아주 긴 친구도 목록 안에서 볼 수 있어요",
        handle: "very_long_friend_handle",
        profileImageUrl: null,
      },
    ],
  },
};
