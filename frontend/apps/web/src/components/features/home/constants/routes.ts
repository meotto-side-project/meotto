export const HOME_ROUTES = {
  home: "/",
  myBoard: "/my",
  friends: "/friends",
  newLetters: "/new-letters",
  friendBoard: (memberId: number) => `/friends/${memberId}`,
} as const;
