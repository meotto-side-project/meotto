import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { friendQueryKeys } from "../../constants/queryKeys";
import type { FriendSearchResponse } from "../../schemas/friends";
import FriendSearchScreen from "./FriendSearchScreen";

const results: FriendSearchResponse = [
  {
    id: 2,
    nickname: "김지운",
    handle: "jiuni",
    profileImageUrl: null,
    isFriend: false,
  },
  {
    id: 3,
    nickname: "이토마",
    handle: "tomato_lee",
    profileImageUrl: null,
    isFriend: true,
  },
];

const createClient = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  });
  client.setQueryData(friendQueryKeys.search("지"), results);
  return client;
};

const meta = {
  title: "features/friends/FriendSearchScreen",
  component: FriendSearchScreen,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <QueryClientProvider client={createClient()}>
        <Story />
      </QueryClientProvider>
    ),
  ],
  args: {
    onCancel: () => {},
    onTabSelect: () => {},
  },
} satisfies Meta<typeof FriendSearchScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const WithResults: Story = {
  args: {
    initialQuery: "지",
    renderAction: (item) =>
      item.isFriend ? (
        <span className="rounded-sm bg-logo-red p-2.5 text-label font-medium text-white">
          친구
        </span>
      ) : (
        <span className="rounded-sm bg-logo-red/10 p-2.5 text-label font-medium text-logo-red">
          친구 추가
        </span>
      ),
  },
};
