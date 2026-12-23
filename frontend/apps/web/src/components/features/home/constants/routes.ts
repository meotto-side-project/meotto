export const HOME_ROUTES = {
  home: "/",
  myBoard: "/my",
  friends: "/friends",
  newLetters: "/letters",
  friendBoard: (memberId: number) => `/friends/${memberId}`,
} as const;
