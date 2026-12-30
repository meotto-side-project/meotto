export const BOARD_MESSAGES = {
  title: "내 칭찬판",
  menu: "계정 관리",
  totalLabel: "내 상자 속 전체 토마토",
  totalCount: (count: number) => `${count}개`,
  boxLabel: "토마토 상자",
  loading: "칭찬판을 불러오고 있어요.",
  loadFailed: "칭찬판을 불러오지 못했어요.",
  retry: "다시 시도",
  topKeywordsTitle: "많이 받은 칭찬",
  topKeywordsLoading: "받은 칭찬을 불러오고 있어요.",
  topKeywordsLoadFailed: "받은 칭찬을 불러오지 못했어요.",
  topKeywordsEmpty: "아직 받은 칭찬 키워드가 없어요.",
} as const;
