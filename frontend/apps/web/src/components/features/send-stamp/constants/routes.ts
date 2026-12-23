export const SEND_STAMP_ROUTES = {
  friendSelect: "/send-stamp",
  message: (friendId: number) => `/send-stamp/message?friendId=${friendId}`,
  // 비회원 홈(MEO-148) 미구현, 자리만 둔 경로다.
  guestHome: (token: string) => `/guest-home/${encodeURIComponent(token)}`,
} as const;
