import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { SessionEndContext } from "@/lib/auth/sessionEndContext";

import LogoutButton from "./LogoutButton";

const meta = {
  title: "features/account/LogoutButton",
  component: LogoutButton,
  decorators: [
    (Story) => (
      <QueryClientProvider client={new QueryClient()}>
        <SessionEndContext value={() => {}}>
          <div className="w-84.5">
            <Story />
          </div>
        </SessionEndContext>
      </QueryClientProvider>
    ),
  ],
} satisfies Meta<typeof LogoutButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
