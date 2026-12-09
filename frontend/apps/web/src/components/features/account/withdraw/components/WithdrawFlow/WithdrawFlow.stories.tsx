import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import WithdrawFlow from "./WithdrawFlow";

const QueryDecorator = ({ children }: { children: ReactNode }) => {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

const meta = {
  title: "features/account/withdraw/WithdrawFlow",
  component: WithdrawFlow,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <QueryDecorator>
        <Story />
      </QueryDecorator>
    ),
  ],
} satisfies Meta<typeof WithdrawFlow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
