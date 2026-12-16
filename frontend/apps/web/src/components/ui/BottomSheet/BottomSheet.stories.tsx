import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Button from "../Button/Button";
import BottomSheet from "./BottomSheet";

const meta = {
  title: "ui/BottomSheet",
  component: BottomSheet,
  parameters: { layout: "fullscreen" },
  args: {
    open: true,
    onClose: () => {},
    title: "친구",
    children: <p className="text-body-m text-gray-700">시트 내용</p>,
  },
} satisfies Meta<typeof BottomSheet>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithAction: Story = {
  args: {
    action: <Button>메시지 작성</Button>,
  },
};
