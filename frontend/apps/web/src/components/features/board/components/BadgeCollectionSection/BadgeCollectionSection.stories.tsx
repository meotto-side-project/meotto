import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { boardQueryKeys } from "../../constants/queryKeys";
import { type BadgesResponse } from "../../schemas/board";
import BadgeCollectionSection from "./BadgeCollectionSection";

const withBadges = (acquired: readonly string[]) => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  });
  const data: BadgesResponse = [
    "KETCHUP",
    "PASTA",
    "JUICE",
    "PIZZA",
    "SALAD",
    "HAMBURGER",
  ].map((badgeType) => ({ badgeType, acquired: acquired.includes(badgeType) }));
  client.setQueryData(boardQueryKeys.badges(), data);
  return client;
};

const meta = {
  title: "features/board/BadgeCollectionSection",
  component: BadgeCollectionSection,
  parameters: { layout: "fullscreen" },
  args: { onViewAll: () => {}, onShare: () => {} },
} satisfies Meta<typeof BadgeCollectionSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Partial: Story = {
  decorators: [
    (Story) => (
      <QueryClientProvider client={withBadges(["KETCHUP", "PASTA", "JUICE"])}>
        <Story />
      </QueryClientProvider>
    ),
  ],
};

export const AllLocked: Story = {
  decorators: [
    (Story) => (
      <QueryClientProvider client={withBadges([])}>
        <Story />
      </QueryClientProvider>
    ),
  ],
};

export const AllAcquired: Story = {
  decorators: [
    (Story) => (
      <QueryClientProvider
        client={withBadges([
          "KETCHUP",
          "PASTA",
          "JUICE",
          "PIZZA",
          "SALAD",
          "HAMBURGER",
        ])}
      >
        <Story />
      </QueryClientProvider>
    ),
  ],
};
