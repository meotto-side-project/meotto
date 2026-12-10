import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { type ReactNode, useState } from "react";

import AccountSheet from "./AccountSheet";

const meta = {
  title: "features/account/AccountSheet",
  component: AccountSheet,
  parameters: { layout: "fullscreen" },
  args: {
    open: true,
    onClose: () => {},
    children: (
      <p className="text-body-m text-gray-500">
        섹션은 후속 Task에서 children으로 채운다.
      </p>
    ),
  },
} satisfies Meta<typeof AccountSheet>;

export default meta;

type Story = StoryObj<typeof meta>;

const InteractiveSheet = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(true);

  return (
    <div className="p-5">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md bg-gray-900 px-4 py-2 text-button-l text-white"
      >
        계정관리 열기
      </button>
      <AccountSheet open={open} onClose={() => setOpen(false)}>
        {children}
      </AccountSheet>
    </div>
  );
};

export const Open: Story = {
  render: ({ children }) => <InteractiveSheet>{children}</InteractiveSheet>,
};

export const WithBack: Story = {
  name: "하위 시트(뒤로가기)",
  args: { title: "프로필 변경", onBack: () => {} },
};
