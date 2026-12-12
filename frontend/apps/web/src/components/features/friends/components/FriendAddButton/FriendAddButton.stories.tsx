import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import FriendAddButton from "./FriendAddButton";

const meta = {
  title: "features/friends/FriendAddButton",
  component: FriendAddButton,
  args: { friendId: 2, nickname: "김지운", isFriend: false },
  decorators: [
    (Story) => (
      <QueryClientProvider client={new QueryClient()}>
        <Story />
      </QueryClientProvider>
    ),
  ],
} satisfies Meta<typeof FriendAddButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AlreadyFriend: Story = {
  args: { isFriend: true },
};

export const CustomLabel: Story = {
  args: { label: "친구 추가하기" },
};
