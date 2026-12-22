export const SEND_STAMP_ROUTES = {
  friendSelect: "/send-stamp",
  message: (friendId: number) => `/send-stamp/message?friendId=${friendId}`,
} as const;
