import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { toBadgeItems } from "../../constants/badges";
import BadgeDetailModal from "./BadgeDetailModal";

const badges = toBadgeItems([
  { badgeType: "KETCHUP", acquired: true },
  { badgeType: "PASTA", acquired: true },
  { badgeType: "HAMBURGER", acquired: true },
]);

const meta = {
  title: "features/board/BadgeDetailModal",
  component: BadgeDetailModal,
  parameters: { layout: "fullscreen" },
  args: {
    badges,
    initialBadgeType: "HAMBURGER",
    onClose: () => {},
    onShare: () => {},
  },
} satisfies Meta<typeof BadgeDetailModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Acquired: Story = {};

export const Locked: Story = {
  args: { initialBadgeType: "PIZZA" },
};
