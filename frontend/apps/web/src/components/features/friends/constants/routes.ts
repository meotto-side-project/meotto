export const FRIEND_ROUTES = {
  list: "/friends",
  search: "/friends/search",
  profile: (memberId: number) => `/friends/${memberId}`,
  home: "/",
  my: "/my",
} as const;
