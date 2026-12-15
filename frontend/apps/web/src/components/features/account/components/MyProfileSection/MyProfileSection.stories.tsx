import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import {
  type MockMember,
  resetMockMember,
  updateMockMember,
} from "@/mocks/data/memberState";

import MyProfileSection from "./MyProfileSection";

// Storybook에는 MSW 애드온이 없어, 앱과 같은 핸들러 목록(src/mocks/handlers.ts)으로 브라우저 워커를 직접 켠다.
// 계정관리 시트에서 프로필 변경 시트를 여는 흐름은 AccountManageSheet 스토리에서 본다.
let workerReady: Promise<unknown> | undefined;

// 사용자가 올린 사진 대신 저장소에 있는 온보딩 일러스트를 샘플 사진으로 쓴다.
const MOCK_UPLOADED_IMAGE = "/images/onboarding/onboarding-2.svg";

const startMockApi = async (member: Partial<MockMember>) => {
  const { worker } = await import("@/mocks/browser");
  workerReady ??= worker.start({
    quiet: true,
    onUnhandledFrame: "bypass",
    serviceWorker: { url: "./mockServiceWorker.js" },
  });
  await workerReady;
  worker.resetHandlers();
  resetMockMember();
  updateMockMember(member);
  return {};
};

const QueryProvider = ({ children }: { children: ReactNode }) => {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

const meta = {
  title: "features/account/MyProfileSection",
  component: MyProfileSection,
  parameters: { layout: "fullscreen" },
  args: { onEditProfile: () => {} },
  decorators: [
    (Story) => (
      <QueryProvider>
        <Story />
      </QueryProvider>
    ),
  ],
} satisfies Meta<typeof MyProfileSection>;

export default meta;

type Story = StoryObj<typeof meta>;

const signedUpMember: Partial<MockMember> = {
  nickname: "김지운",
  handle: "jiun_kim",
  profileCompleted: true,
};

export const Default: Story = {
  name: "기본",
  loaders: [() => startMockApi(signedUpMember)],
  render: (args) => (
    <div className="p-5">
      <MyProfileSection {...args} />
    </div>
  ),
};

export const WithoutHandle: Story = {
  name: "아이디 없음",
  loaders: [() => startMockApi({ nickname: "김지운", handle: null })],
  render: (args) => (
    <div className="p-5">
      <MyProfileSection {...args} />
    </div>
  ),
};

export const WithPhoto: Story = {
  name: "사진 있음",
  loaders: [
    () =>
      startMockApi({ ...signedUpMember, profileImageUrl: MOCK_UPLOADED_IMAGE }),
  ],
  render: (args) => (
    <div className="p-5">
      <MyProfileSection {...args} />
    </div>
  ),
};
