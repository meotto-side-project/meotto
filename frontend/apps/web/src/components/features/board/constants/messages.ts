export const BOARD_MESSAGES = {
  title: "내 칭찬판",
  menu: "계정 관리",
  totalLabel: "내 상자 속 전체 토마토",
  totalCount: (count: number) => `${count}개`,
  boxLabel: (page: number) => `토마토 상자 ${page}번째 판`,
  carouselLabel: "토마토 상자 판 목록",
  slideLabel: (page: number, pageCount: number) => `${page}/${pageCount}판`,
  stampUnread: "읽지 않은 도장",
  stampRead: "읽은 도장",
  loading: "칭찬판을 불러오고 있어요.",
  loadFailed: "칭찬판을 불러오지 못했어요.",
  retry: "다시 시도",
} as const;
