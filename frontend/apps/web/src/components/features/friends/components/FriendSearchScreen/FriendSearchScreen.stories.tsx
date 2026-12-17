import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useEffect } from "react";

import { friendQueryKeys } from "@/lib/friends/constants/queryKeys";
import type { FriendSearchResponse } from "@/lib/friends/schemas/friends";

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

const createStateClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, retry: false, retryOnMount: false },
    },
  });

export const Loading: Story = {
  args: { initialQuery: "지" },
  decorators: [
    (Story) => {
      useEffect(() => {
        onlineManager.setOnline(false);
        return () => onlineManager.setOnline(true);
      }, []);

      return (
        <QueryClientProvider client={createStateClient()}>
          <Story />
        </QueryClientProvider>
      );
    },
  ],
};

export const NoResults: Story = {
  args: { initialQuery: "없는사람" },
  decorators: [
    (Story) => {
      const client = createStateClient();
      client.setQueryData(friendQueryKeys.search("없는사람"), []);

      return (
        <QueryClientProvider client={client}>
          <Story />
        </QueryClientProvider>
      );
    },
  ],
};

export const Failed: Story = {
  args: { initialQuery: "지" },
  decorators: [
    (Story) => {
      const client = createStateClient();
      client
        .getQueryCache()
        .build(client, { queryKey: friendQueryKeys.search("지") })
        .setState({
          status: "error",
          fetchStatus: "idle",
          error: new Error("search failed"),
          errorUpdateCount: 1,
        });

      return (
        <QueryClientProvider client={client}>
          <Story />
        </QueryClientProvider>
      );
    },
  ],
};
