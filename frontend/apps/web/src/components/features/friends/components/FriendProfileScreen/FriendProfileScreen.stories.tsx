import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { friendQueryKeys } from "../../constants/queryKeys";
import FriendProfileScreen from "./FriendProfileScreen";

const createClient = (profile: {
  id: number;
  nickname: string;
  handle: string;
  isFriend: boolean;
}) => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  client.setQueryData(friendQueryKeys.profile(profile.id), {
    ...profile,
    profileImageUrl: null,
  });
  return client;
};

const notFriendClient = createClient({
  id: 4,
  nickname: "박멋토",
  handle: "meotto_park",
  isFriend: false,
});
const friendClient = createClient({
  id: 2,
  nickname: "김지운",
  handle: "jiwoon",
  isFriend: true,
});

const meta = {
  title: "features/friends/FriendProfileScreen",
  component: FriendProfileScreen,
  parameters: { layout: "fullscreen" },
  args: { memberId: 4 },
} satisfies Meta<typeof FriendProfileScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NotFriend: Story = {
  decorators: [
    (Story) => (
      <QueryClientProvider client={notFriendClient}>
        <Story />
      </QueryClientProvider>
    ),
  ],
};

export const Friend: Story = {
  args: { memberId: 2, onSendTomato: () => {} },
  decorators: [
    (Story) => (
      <QueryClientProvider client={friendClient}>
        <Story />
      </QueryClientProvider>
    ),
  ],
};
