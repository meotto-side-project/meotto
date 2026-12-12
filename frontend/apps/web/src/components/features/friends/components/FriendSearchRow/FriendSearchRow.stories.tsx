import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import FriendSearchRow from "./FriendSearchRow";

const meta = {
  title: "features/friends/FriendSearchRow",
  component: FriendSearchRow,
  decorators: [
    (Story) => (
      <ul className="w-87.5 bg-white">
        <Story />
      </ul>
    ),
  ],
  args: {
    item: {
      id: 2,
      nickname: "김지운",
      handle: "jiuni",
      profileImageUrl: null,
      isFriend: false,
    },
  },
} satisfies Meta<typeof FriendSearchRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithAddAction: Story = {
  args: {
    action: (
      <span className="rounded-sm bg-logo-red/10 p-2.5 text-label font-medium text-logo-red">
        친구 추가
      </span>
    ),
  },
};

export const WithFriendAction: Story = {
  args: {
    item: {
      id: 3,
      nickname: "이토마",
      handle: "tomato_lee",
      profileImageUrl: null,
      isFriend: true,
    },
    action: (
      <span className="rounded-sm bg-logo-red p-2.5 text-label font-medium text-white">
        친구
      </span>
    ),
  },
};

export const WithoutHandle: Story = {
  args: {
    item: {
      id: 9,
      nickname: "무명",
      handle: null,
      profileImageUrl: null,
      isFriend: false,
    },
  },
};
