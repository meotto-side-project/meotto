export const SEND_STAMP_ROUTES = {
  friendSelect: "/send-stamp",
  message: (friendId: number) => `/send-stamp/message?friendId=${friendId}`,
  complete: (id: number) => `/send-stamp/complete/${id}`,
  guestComplete: (token: string, id: number) =>
    `/send-stamp/guest/${encodeURIComponent(token)}/complete/${id}`,
  // 비회원 홈(MEO-148, home/constants/routes의 guestHome)과 같은 경로다. feature끼리 import하지 않아 값을 따로 둔다.
  guestHome: (token: string) => `/send/${encodeURIComponent(token)}/done`,
} as const;
