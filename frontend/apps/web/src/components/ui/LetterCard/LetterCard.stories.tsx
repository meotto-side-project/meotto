import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import LetterCard from "./LetterCard";

const meta = {
  title: "ui/LetterCard",
  component: LetterCard,
  args: {
    createdAt: "2026-09-20T10:00:00",
    label: "To",
    name: "Jimini",
    keywords: ["재미있어요", "다정해요"],
    message:
      "어쩌고 저쩌고 칭찬해. 늘 먼저 하는 너의 모습은 정말 멋있어. 어쩌고 저쩌고 칭찬해. 늘 먼저 하는 너의 모습은 정말 멋있어.",
  },
  decorators: [
    (Story) => (
      <div className="w-81.25 bg-sky p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof LetterCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const To: Story = {};

export const FromClickable: Story = {
  args: { label: "From", name: "이토마", onNameClick: () => {} },
};

export const KeywordsOnly: Story = { args: { message: null } };

export const MessageOnly: Story = { args: { keywords: [] } };
