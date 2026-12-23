import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { friendQueryKeys } from "@/lib/friends/constants/queryKeys";
import { type FriendListResponse } from "@/lib/friends/schemas/friends";

import MessageComposeScreen from "./MessageComposeScreen";

const friends: FriendListResponse = [
  { id: 3, nickname: "Jimini", handle: null, profileImageUrl: null },
];

const createClient = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  });
  client.setQueryData(friendQueryKeys.list(), friends);
  return client;
};

// 칩이나 메시지를 넣고 버튼을 1초 눌러 도장 연출을 본다. Storybook에는 API 목이 없어 편지 보내기는 실패 토스트로 끝난다.
const meta = {
  title: "features/send-stamp/MessageComposeScreen",
  component: MessageComposeScreen,
  parameters: { layout: "fullscreen" },
  args: { friendId: "3" },
  decorators: [
    (Story) => (
      <QueryClientProvider client={createClient()}>
        <Story />
      </QueryClientProvider>
    ),
  ],
} satisfies Meta<typeof MessageComposeScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
