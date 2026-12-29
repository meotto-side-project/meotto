import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { saveSentStamp } from "../../utils/sentStampStorage";
import SendCompleteScreen from "./SendCompleteScreen";

const STORY_STAMP_ID = 1;

// 화면은 전송 직후 sessionStorage에 담긴 값을 읽으므로 렌더 전에 넣어 둔다.
const meta = {
  title: "features/send-stamp/SendCompleteScreen",
  component: SendCompleteScreen,
  parameters: { layout: "fullscreen" },
  args: { stampId: String(STORY_STAMP_ID), homePath: "/" },
  beforeEach: () => {
    saveSentStamp({
      id: STORY_STAMP_ID,
      createdAt: "2026-09-20T10:00:00",
      receiverNickname: "Jimini",
      keywords: ["재미있어요", "다정해요"],
      message:
        "어쩌고 저쩌고 칭찬해. 늘 먼저 하는 너의 모습은 정말 멋있어. 어쩌고 저쩌고 칭찬해. 늘 먼저 하는 너의 모습은 정말 멋있어.",
    });
  },
} satisfies Meta<typeof SendCompleteScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
