import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import type { SentPraiseVisibility } from "../../../schemas/account";
import {
  SENT_PRAISE_VISIBILITY_OPTIONS,
  SETTING_LABELS,
} from "../../constants/settings";
import SettingSegmentRow from "./SettingSegmentRow";

const SentPraiseVisibilityRow = ({
  initialValue,
  disabled,
}: {
  initialValue: SentPraiseVisibility;
  disabled: boolean;
}) => {
  const [value, setValue] = useState(initialValue);

  return (
    <SettingSegmentRow
      label={SETTING_LABELS.sentPraiseVisibility}
      options={SENT_PRAISE_VISIBILITY_OPTIONS}
      value={value}
      disabled={disabled}
      onValueChange={setValue}
    />
  );
};

const meta = {
  title: "features/account/settings/SettingSegmentRow",
  component: SentPraiseVisibilityRow,
  args: { initialValue: "ALL", disabled: false },
  argTypes: {
    initialValue: {
      control: "inline-radio",
      options: SENT_PRAISE_VISIBILITY_OPTIONS.map((option) => option.value),
    },
  },
  decorators: [
    (Story) => (
      <div className="max-w-84.5 p-5">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SentPraiseVisibilityRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const All: Story = {};

export const NameOnly: Story = { args: { initialValue: "NAME_ONLY" } };

export const Disabled: Story = { args: { disabled: true } };
