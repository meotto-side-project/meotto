import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import FriendProfileScreen from "./FriendProfileScreen";

const meta = {
  title: "features/friends/FriendProfileScreen",
  component: FriendProfileScreen,
  parameters: { layout: "fullscreen" },
  args: { memberId: 4 },
  decorators: [
    (Story) => (
      <QueryClientProvider client={new QueryClient()}>
        <Story />
      </QueryClientProvider>
    ),
  ],
} satisfies Meta<typeof FriendProfileScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NotFriend: Story = {};

export const Friend: Story = {
  args: { memberId: 2, onSendTomato: () => {} },
};
