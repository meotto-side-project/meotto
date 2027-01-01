import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { stampQueryKeys } from "../../constants/queryKeys";
import { SENT_STAMP_STORAGE_KEYS } from "../../constants/storage";
import type { SentStamp } from "../../schemas/sentStamp";
import SendCompleteScreen from "./SendCompleteScreen";

const STORY_STAMP_ID = 1;
const queryKey = stampQueryKeys.sent("member", STORY_STAMP_ID);

// Storybook에는 API 목이 없어, 만들어 둔 상태가 마운트 때 다시 요청되거나 지워지지 않게 한다.
const createClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity, retry: false, retryOnMount: false },
    },
  });

const withSentStamp = () => {
  const client = createClient();
  const data: SentStamp = {
    id: STORY_STAMP_ID,
    createdAt: "2026-09-20T10:00:00",
    receiverNickname: "Jimini",
    keywords: ["재미있어요", "다정해요"],
    message:
      "어쩌고 저쩌고 칭찬해. 늘 먼저 하는 너의 모습은 정말 멋있어. 어쩌고 저쩌고 칭찬해. 늘 먼저 하는 너의 모습은 정말 멋있어.",
  };
  client.setQueryData(queryKey, data);
  return client;
};

const withQueryFn = (queryFn: () => Promise<SentStamp>) => {
  const client = createClient();
  void client.prefetchQuery({ queryKey, queryFn });
  return client;
};

const meta = {
  title: "features/send-stamp/SendCompleteScreen",
  component: SendCompleteScreen,
  parameters: { layout: "fullscreen" },
  args: { stampId: String(STORY_STAMP_ID), sender: "member", homePath: "/" },
  // 확인을 눌러 본 뒤에도 스토리를 다시 열 수 있게 한다.
  beforeEach: () => {
    window.sessionStorage.removeItem(
      SENT_STAMP_STORAGE_KEYS.confirmed(STORY_STAMP_ID),
    );
  },
  decorators: [
    (Story, { parameters }) => (
      <QueryClientProvider client={parameters.client as QueryClient}>
        <Story />
      </QueryClientProvider>
    ),
  ],
} satisfies Meta<typeof SendCompleteScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = { parameters: { client: withSentStamp() } };

export const Loading: Story = {
  parameters: { client: withQueryFn(() => new Promise(() => {})) },
};

export const LoadFailed: Story = {
  parameters: {
    client: withQueryFn(() => Promise.reject(new Error("조회 실패"))),
  },
};
