import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { NEW_TOMATO_BANNER_STORAGE_KEY } from "../../constants/storage";
import NewTomatoBanner from "./NewTomatoBanner";

const meta = {
  title: "features/notification/NewTomatoBanner",
  component: NewTomatoBanner,
  args: { memberId: 1, nickname: "지운", unreadLetterIds: [1, 2, 3] },
  // 이전에 닫은 기록이 남아 있으면 배너가 보이지 않으므로 렌더링 전에 지운다.
  beforeEach: ({ args }) => {
    window.localStorage.removeItem(
      NEW_TOMATO_BANNER_STORAGE_KEY(args.memberId),
    );
  },
} satisfies Meta<typeof NewTomatoBanner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongNickname: Story = {
  args: { nickname: "멋쟁이토마토농장주인" },
};
