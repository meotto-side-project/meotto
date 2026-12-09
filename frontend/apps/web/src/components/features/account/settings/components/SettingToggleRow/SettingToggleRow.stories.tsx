import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import SettingToggleRow from "./SettingToggleRow";

const meta = {
  title: "features/account/settings/SettingToggleRow",
  component: SettingToggleRow,
  args: {
    label: "칭찬 알림",
    checked: true,
    onCheckedChange: () => {},
  },
  decorators: [
    (Story) => (
      <div className="max-w-84.5 p-5">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SettingToggleRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const On: Story = {};

// Figma에는 On 상태만 있어 Off 모양은 토큰으로 임의 처리했다.
export const Off: Story = { args: { checked: false } };

export const Disabled: Story = { args: { disabled: true } };
