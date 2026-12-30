export const BOARD_MESSAGES = {
  title: "내 칭찬판",
  menu: "계정 관리",
  totalLabel: "내 상자 속 전체 토마토",
  totalCount: (count: number) => `${count}개`,
  boxLabel: "토마토 상자",
  loading: "칭찬판을 불러오고 있어요.",
  loadFailed: "칭찬판을 불러오지 못했어요.",
  retry: "다시 시도",
} as const;

export const BADGE_MESSAGES = {
  sectionTitle: "배지 컬렉션",
  viewAll: "전체보기",
  back: "뒤로가기",
  close: "닫기",
  share: "내 배지 공유하기",
  loading: "배지를 불러오고 있어요.",
  loadFailed: "배지를 불러오지 못했어요.",
  retry: "다시 시도",
  gridLabel: "배지 목록",
  dotsLabel: "배지 선택",
  badgeName: (name: string) => `${name} 배지`,
  dotLabel: (name: string) => `${name} 배지 보기`,
  tileLabel: (name: string, acquired: boolean) =>
    `${name} 배지, ${acquired ? "획득" : "잠김"}`,
  // 배지별 획득 사유는 디자인 확정 전이라 임시 공통 문구를 쓴다(F-31).
  acquiredReason: (name: string) => `${name} 배지를 획득했어요`,
  lockedReason: "아직 획득하지 못한 배지예요",
} as const;
