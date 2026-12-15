import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { friendQueryKeys } from "../../../friends/constants/queryKeys";
import { type FriendListResponse } from "../../../friends/schemas/friends";
import FriendSelectSheet from "./FriendSelectSheet";

const friends: FriendListResponse = [
  { id: 1, nickname: "Jimini", handle: null, profileImageUrl: null },
  { id: 2, nickname: "김지운", handle: null, profileImageUrl: null },
  { id: 3, nickname: "이수아", handle: null, profileImageUrl: null },
  { id: 4, nickname: "지민", handle: null, profileImageUrl: null },
  { id: 5, nickname: "강태양", handle: null, profileImageUrl: null },
  { id: 6, nickname: "최민준", handle: null, profileImageUrl: null },
];

const createClient = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  });
  client.setQueryData(friendQueryKeys.list(), friends);
  return client;
};

const meta = {
  title: "features/send-stamp/FriendSelectSheet",
  component: FriendSelectSheet,
  parameters: { layout: "fullscreen" },
  args: { open: true, onClose: () => {} },
  decorators: [
    (Story) => (
      <QueryClientProvider client={createClient()}>
        <Story />
      </QueryClientProvider>
    ),
  ],
} satisfies Meta<typeof FriendSelectSheet>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
