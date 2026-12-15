export const SEND_STAMP_ROUTES = {
  message: (friendId: number) => `/send-stamp/message?friendId=${friendId}`,
} as const;
