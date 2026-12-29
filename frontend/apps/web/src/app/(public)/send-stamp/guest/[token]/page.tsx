import type { Metadata } from "next";
import { notFound } from "next/navigation";

import GuestMessageComposeScreen from "@/components/features/send-stamp/components/GuestMessageComposeScreen/GuestMessageComposeScreen";
import { resolveShareLink } from "@/components/features/share-link/utils/resolveShareLink";

// cacheComponents에서 params를 Suspense 밖에서 쓰면 빌드가 실패한다(s/[token]과 같은 이유).
export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ token: string }> };

export default async function GuestSendStampPage({ params }: Props) {
  const { token } = await params;
  const receiver = await resolveShareLink(token).catch(() => null);
  if (!receiver) {
    notFound();
  }
  return (
    <GuestMessageComposeScreen
      token={token}
      receiverNickname={receiver.receiverNickname}
    />
  );
}
