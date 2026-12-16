export const FRIEND_ROUTES = {
  list: "/friends",
  search: "/friends/search",
  profile: (memberId: number) => `/friends/${memberId}`,
  sendStamp: (memberId: number) => `/send-stamp/message?friendId=${memberId}`,
  home: "/",
  my: "/my",
} as const;
