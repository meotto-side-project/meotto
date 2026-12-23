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
