import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import type { StampKeyword } from "../../constants/compose";
import KeywordPicker from "./KeywordPicker";

const meta = {
  title: "features/send-stamp/KeywordPicker",
  component: KeywordPicker,
  args: { selected: [], disabled: false, onToggle: () => {} },
} satisfies Meta<typeof KeywordPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: function Render(args) {
    const [selected, setSelected] = useState<StampKeyword[]>([]);
    return (
      <KeywordPicker
        {...args}
        selected={selected}
        onToggle={(keyword) =>
          setSelected((current) =>
            current.includes(keyword)
              ? current.filter((item) => item !== keyword)
              : [...current, keyword],
          )
        }
      />
    );
  },
};

// 도장을 찍은 뒤의 모습. 선택은 유지되고 칩을 누를 수 없다.
export const Stamped: Story = {
  args: { selected: ["재미있어요"], disabled: true },
};
