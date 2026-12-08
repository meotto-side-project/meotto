import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { type ReactNode, useState } from "react";

import { PROFILE_IMAGE_ENDPOINT } from "@/lib/profileImage/uploadProfileImage";
import { apiUrl } from "@/mocks/apiUrl";
import {
  type MockMember,
  resetMockMember,
  updateMockMember,
} from "@/mocks/data/memberState";

import AccountSheet from "../AccountSheet/AccountSheet";
import ProfileEditSheet from "../ProfileEditSheet/ProfileEditSheet";
import MyProfileSection from "./MyProfileSection";

// Storybook에는 MSW 애드온이 없어, 앱과 같은 핸들러 목록(src/mocks/handlers.ts)으로 브라우저 워커를 직접 켠다.
let workerReady: Promise<unknown> | undefined;

const MOCK_UPLOADED_IMAGE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><rect width='300' height='300' fill='%23ee2615'/><circle cx='150' cy='150' r='80' fill='%233b8301'/></svg>";

const startMockApi = async (member: Partial<MockMember>) => {
  const { worker } = await import("@/mocks/browser");
  workerReady ??= worker.start({
    quiet: true,
    onUnhandledFrame: "bypass",
    serviceWorker: { url: "./mockServiceWorker.js" },
  });
  await workerReady;
  // 업로드 목이 주는 기본 URL은 실제로 열리지 않는 도메인이라 스토리에서는 미리보기가 보이는 data URL로 바꾼다.
  // resetHandlers에 핸들러를 넘기면 기본 목록 전체가 그것으로 바뀌므로, 초기화 후 use로 덧붙인다.
  worker.resetHandlers();
  worker.use(
    http.post(apiUrl(PROFILE_IMAGE_ENDPOINT), () =>
      HttpResponse.json({ imageUrl: MOCK_UPLOADED_IMAGE }, { status: 201 }),
    ),
  );
  resetMockMember();
  updateMockMember(member);
  return {};
};

const dispatchPicked = (payload: unknown) =>
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { type: "PROFILE_IMAGE_PICKED", payload },
    }),
  );

const MockBridgeControls = () => (
  <div className="fixed inset-x-0 top-0 z-60 flex flex-wrap gap-2 bg-white/90 p-2 text-caption">
    <span className="self-center text-gray-500">브리지 응답(목)</span>
    <button
      type="button"
      className="rounded-sm bg-gray-800 px-3 py-1 text-white"
      onClick={() =>
        dispatchPicked({
          status: "picked",
          mimeType: "image/jpeg",
          base64: btoa("mock-image"),
        })
      }
    >
      사진 선택됨
    </button>
    <button
      type="button"
      className="rounded-sm bg-gray-50 px-3 py-1 text-gray-700"
      onClick={() => dispatchPicked({ status: "denied" })}
    >
      권한 거부
    </button>
    <button
      type="button"
      className="rounded-sm bg-gray-50 px-3 py-1 text-gray-700"
      onClick={() => dispatchPicked({ status: "cancelled" })}
    >
      취소
    </button>
  </div>
);

const AccountProfileFlow = () => {
  const [accountOpen, setAccountOpen] = useState(true);
  const [editing, setEditing] = useState(false);
  const backToAccount = () => setEditing(false);

  return (
    <div className="p-5 pt-16">
      <MockBridgeControls />
      <button
        type="button"
        onClick={() => setAccountOpen(true)}
        className="rounded-md bg-gray-900 px-4 py-2 text-button-l text-white"
      >
        계정관리 열기
      </button>
      <AccountSheet
        open={accountOpen && !editing}
        onClose={() => setAccountOpen(false)}
      >
        <MyProfileSection onEditProfile={() => setEditing(true)} />
      </AccountSheet>
      <ProfileEditSheet
        open={accountOpen && editing}
        onBack={backToAccount}
        onClose={() => {
          setEditing(false);
          setAccountOpen(false);
        }}
        onSaved={backToAccount}
      />
    </div>
  );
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

export const InAccountSheet: Story = {
  name: "계정관리 시트에서 프로필 변경",
  loaders: [() => startMockApi(signedUpMember)],
  render: () => <AccountProfileFlow />,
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
