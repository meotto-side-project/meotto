import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import FriendsList from "../FriendsList/FriendsList";
import FriendsTabScreen from "./FriendsTabScreen";

const meta = {
  title: "features/friends/FriendsTabScreen",
  component: FriendsTabScreen,
  parameters: { layout: "fullscreen" },
  args: {
    searching: false,
    query: "",
    onQueryChange: () => {},
    onSearchStart: () => {},
    onSearchCancel: () => {},
    onAddFriendClick: () => {},
    onTabSelect: () => {},
  },
} satisfies Meta<typeof FriendsTabScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithListSlot: Story = {
  args: {
    children: (
      <FriendsList
        friends={[
          {
            id: 3,
            nickname: "이토마",
            handle: "tomato_lee",
            profileImageUrl: null,
          },
          {
            id: 2,
            nickname: "김지운",
            handle: "jiwoon",
            profileImageUrl: null,
          },
        ]}
      />
    ),
  },
};

export const Searching: Story = {
  args: { searching: true, query: "지" },
};
