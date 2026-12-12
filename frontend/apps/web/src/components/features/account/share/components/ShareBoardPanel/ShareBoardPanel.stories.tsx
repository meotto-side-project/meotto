import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import AccountSheet from "../../../components/AccountSheet/AccountSheet";
import ShareBoardPanel from "./ShareBoardPanel";

const SAMPLE_URL = "https://meotto.io.kr/s/mock-share-token";

// Storybook에는 QueryClient와 MSW가 없어 API를 쓰는 ShareBoardSection 대신
// 조회 상태를 직접 넘기는 ShareBoardPanel로 보여준다.
const meta = {
  title: "features/account/share/ShareBoardPanel",
  component: ShareBoardPanel,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="w-84.5">
        <Story />
      </div>
    ),
  ],
  args: {
    state: { status: "success", url: SAMPLE_URL },
  },
} satisfies Meta<typeof ShareBoardPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = {
  args: { state: { status: "pending" } },
};

export const Error: Story = {
  args: {
    state: { status: "error", isRetrying: false, onRetry: () => {} },
  },
};

export const InAccountSheet: Story = {
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <AccountSheet open onClose={() => {}}>
        <Story />
      </AccountSheet>
    ),
  ],
};
