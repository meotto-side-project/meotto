export const SEND_STAMP_ROUTES = {
  friendSelect: "/send-stamp",
  message: (friendId: number) => `/send-stamp/message?friendId=${friendId}`,
  complete: (id: number) => `/send-stamp/complete/${id}`,
} as const;
