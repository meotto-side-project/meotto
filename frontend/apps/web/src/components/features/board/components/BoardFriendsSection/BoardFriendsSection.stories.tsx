import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { boardQueryKeys } from "../../constants/queryKeys";
import { type BoardFriendsResponse } from "../../schemas/board";
import BoardFriendsSection from "./BoardFriendsSection";

const withFriends = (data: BoardFriendsResponse) => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  });
  client.setQueryData(boardQueryKeys.friends(), data);
  return client;
};

const manyFriends: BoardFriendsResponse = Array.from(
  { length: 30 },
  (_, index) => ({
    friendId: index + 1,
    nickname: `친구 ${index + 1}`,
    profileImageUrl: null,
    exchangeCount: 30 - index,
  }),
);

const meta = {
  title: "features/board/BoardFriendsSection",
  component: BoardFriendsSection,
} satisfies Meta<typeof BoardFriendsSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  decorators: [
    (Story) => (
      <QueryClientProvider
        client={withFriends([
          {
            friendId: 2,
            nickname: "김지운",
            profileImageUrl: null,
            exchangeCount: 16,
          },
          {
            friendId: 3,
            nickname: "이토마",
            profileImageUrl: null,
            exchangeCount: 3,
          },
        ])}
      >
        <Story />
      </QueryClientProvider>
    ),
  ],
};

export const Many: Story = {
  decorators: [
    (Story) => (
      <QueryClientProvider client={withFriends(manyFriends)}>
        <Story />
      </QueryClientProvider>
    ),
  ],
};

export const Empty: Story = {
  decorators: [
    (Story) => (
      <QueryClientProvider client={withFriends([])}>
        <Story />
      </QueryClientProvider>
    ),
  ],
};
