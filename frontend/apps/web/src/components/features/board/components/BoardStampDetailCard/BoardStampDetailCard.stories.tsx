import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { boardQueryKeys } from "../../constants/queryKeys";
import { type BoardStampDetail } from "../../schemas/board";
import BoardStampDetailCard from "./BoardStampDetailCard";

const STAMP_ID = 1;

const withDetail = (overrides: Partial<BoardStampDetail> = {}) => {
  const client = new QueryClient();
  const data: BoardStampDetail = {
    id: STAMP_ID,
    senderNickname: "김지운",
    keywords: ["재미있어요", "다정해요"],
    message: "어쩌고 저쩌고 칭찬해. 늘 먼저 하는 너의 모습은 정말 멋있어.",
    createdAt: "2026-09-20T00:00:00",
    ...overrides,
  };
  client.setQueryData(boardQueryKeys.stampDetail(STAMP_ID), data);
  return client;
};

const meta = {
  title: "features/board/BoardStampDetailCard",
  component: BoardStampDetailCard,
  args: { stampId: STAMP_ID },
  decorators: [
    (Story, { parameters }) => (
      <QueryClientProvider client={parameters.client as QueryClient}>
        <div className="w-87 bg-gray-50 p-4">
          <Story />
        </div>
      </QueryClientProvider>
    ),
  ],
} satisfies Meta<typeof BoardStampDetailCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = { parameters: { client: withDetail() } };

export const NoKeywords: Story = {
  parameters: { client: withDetail({ keywords: [] }) },
};

export const NoMessage: Story = {
  parameters: { client: withDetail({ message: null }) },
};

export const NoSenderName: Story = {
  parameters: { client: withDetail({ senderNickname: null }) },
};
