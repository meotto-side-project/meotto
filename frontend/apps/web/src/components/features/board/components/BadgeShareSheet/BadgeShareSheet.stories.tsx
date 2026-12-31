import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { toBadgeItems } from "../../constants/badges";
import BadgeShareSheet from "./BadgeShareSheet";

const [hamburger] = toBadgeItems([
  { badgeType: "HAMBURGER", acquired: true },
]).filter((badge) => badge.badgeType === "HAMBURGER");

const meta = {
  title: "features/board/BadgeShareSheet",
  component: BadgeShareSheet,
  parameters: { layout: "fullscreen" },
  args: {
    badge: hamburger!,
    onClose: () => {},
  },
} satisfies Meta<typeof BadgeShareSheet>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
