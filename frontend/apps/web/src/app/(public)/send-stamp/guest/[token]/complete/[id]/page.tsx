import type { Metadata } from "next";

import SendCompleteScreen from "@/components/features/send-stamp/components/SendCompleteScreen/SendCompleteScreen";
import { SEND_STAMP_ROUTES } from "@/components/features/send-stamp/constants/routes";

// cacheComponents에서 params를 Suspense 밖에서 쓰면 빌드가 실패한다(guest/[token]과 같은 이유).
export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ token: string; id: string }> };

// 비회원 전달 완료 화면. 확인과 뒤로가기는 받는 사람의 비회원 홈으로 보낸다.
export default async function GuestSendStampCompletePage({ params }: Props) {
  const { token, id } = await params;

  return (
    <SendCompleteScreen
      stampId={id}
      sender="guest"
      homePath={SEND_STAMP_ROUTES.guestHome(token)}
    />
  );
}
