import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { boardQueryKeys } from "../../constants/queryKeys";
import { type BoardStamp, type BoardStampsResponse } from "../../schemas/board";
import BoardScreen from "./BoardScreen";

const withStamps = (totalCount: number) => {
  const client = new QueryClient();
  const data: BoardStampsResponse = {
    content: [],
    totalCount,
    page: 0,
    size: 20,
  };
  client.setQueryData(boardQueryKeys.stamps(0), data);
  return client;
};

const meta = {
  title: "features/board/BoardScreen",
  component: BoardScreen,
  args: { onMenuClick: () => {}, onTabSelect: () => {} },
} satisfies Meta<typeof BoardScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

const stampOf = (id: number): BoardStamp => ({
  id,
  senderNickname: id % 5 === 0 ? null : "김지운",
  read: id < 38,
  createdAt: "2026-09-01T00:00:00",
});

const withManyStamps = () => {
  const client = new QueryClient();
  const totalCount = 47;
  [0, 1, 2].forEach((page) => {
    const data: BoardStampsResponse = {
      content: Array.from(
        { length: Math.min(20, totalCount - page * 20) },
        (_, index) => stampOf(page * 20 + index + 1),
      ),
      totalCount,
      page,
      size: 20,
    };
    client.setQueryData(boardQueryKeys.stamps(page), data);
  });
  return client;
};

export const Default: Story = {
  decorators: [
    (Story) => (
      <QueryClientProvider client={withStamps(27)}>
        <Story />
      </QueryClientProvider>
    ),
  ],
};

export const ManyStamps: Story = {
  decorators: [
    (Story) => (
      <QueryClientProvider client={withManyStamps()}>
        <Story />
      </QueryClientProvider>
    ),
  ],
};
