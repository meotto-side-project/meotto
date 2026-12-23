export const HOME_ROUTES = {
  home: "/",
  myBoard: "/my",
  newLetters: "/new-letters",
  friendBoard: (memberId: number) => `/friends/${memberId}`,
} as const;
