export const HOME_MESSAGES = {
  title: "홈",
  tagline: "토마토 도장으로 전하는 마음",
  badgeLabel: (month: number) => `나의 ${month}월 토마토`,
  emptyBox: "토마토 박스가 텅 비어있어요",
  envelopeHint: "편지를 클릭해서 받은 토마토를 확인해보세요!",
  openLetters: "새 편지 열기",
  addStamp: "친구에게 토마토 보내기",
  shelfLabel: (index: number) => `선반 ${index}`,
  loading: "홈을 불러오고 있어요.",
  loadFailed: "홈을 불러오지 못했어요.",
  retry: "다시 시도",
} as const;
