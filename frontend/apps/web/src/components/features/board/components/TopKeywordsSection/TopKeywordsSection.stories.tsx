import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { BOARD_TOP_KEYWORDS_LIMIT } from "../../constants/board";
import { boardQueryKeys } from "../../constants/queryKeys";
import { type TopKeywordsResponse } from "../../schemas/board";
import TopKeywordsSection from "./TopKeywordsSection";

const withKeywords = (data: TopKeywordsResponse) => {
  const client = new QueryClient();
  client.setQueryData(
    boardQueryKeys.topKeywords(BOARD_TOP_KEYWORDS_LIMIT),
    data,
  );
  return client;
};

const meta = {
  title: "features/board/TopKeywordsSection",
  component: TopKeywordsSection,
} satisfies Meta<typeof TopKeywordsSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  decorators: [
    (Story) => (
      <QueryClientProvider
        client={withKeywords([
          { keyword: "재미있어요", count: 12 },
          { keyword: "센스있어요", count: 9 },
          { keyword: "다정해요", count: 9 },
        ])}
      >
        <Story />
      </QueryClientProvider>
    ),
  ],
};

export const Empty: Story = {
  decorators: [
    (Story) => (
      <QueryClientProvider client={withKeywords([])}>
        <Story />
      </QueryClientProvider>
    ),
  ],
};
