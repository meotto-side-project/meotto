export const HOME_ROUTES = {
  home: "/",
  myBoard: "/my",
  friendBoard: (memberId: number) => `/friends/${memberId}`,
} as const;
