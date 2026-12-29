export const HOME_LETTER_MESSAGES = {
  back: "뒤로가기",
  confirm: "확인",
  loading: "불러오는 중이에요.",
  loadFailed: "편지를 불러오지 못했어요.",
  readFailed: "읽음 처리에 실패했어요. 다시 시도해 주세요.",
  retry: "다시 시도",
  carouselLabel: "새 편지",
  page: (current: number, total: number) => `${total}장 중 ${current}번째 편지`,
  from: "From",
  anonymousSender: "익명의 토마토",
} as const;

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
