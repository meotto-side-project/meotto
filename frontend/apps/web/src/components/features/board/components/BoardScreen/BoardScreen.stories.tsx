import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { boardQueryKeys } from "../../constants/queryKeys";
import { type BoardStampsResponse } from "../../schemas/board";
import BoardScreen from "./BoardScreen";

const withStamps = (totalCount: number) => {
  const client = new QueryClient();
  const data: BoardStampsResponse = {
    content: [],
    totalCount,
    page: 0,
    size: 15,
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

export const Default: Story = {
  decorators: [
    (Story) => (
      <QueryClientProvider client={withStamps(27)}>
        <Story />
      </QueryClientProvider>
    ),
  ],
};
