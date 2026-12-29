export const GUEST_HOME_MESSAGES = {
  createBoard: "내 칭찬판 만들기",
} as const;

export const guestBadgeLabel = (owner: string, month: number) =>
  `${owner}의 ${month}월 토마토`;
