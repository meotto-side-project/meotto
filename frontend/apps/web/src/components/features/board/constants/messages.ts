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
  topKeywordsTitle: "많이 받은 칭찬",
  topKeywordsLoading: "받은 칭찬을 불러오고 있어요.",
  topKeywordsLoadFailed: "받은 칭찬을 불러오지 못했어요.",
  topKeywordsEmpty: "아직 받은 칭찬 키워드가 없어요.",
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
} as const;

// 토스트 문구는 Spec과 Figma에 없어 임시로 둔 문구다. 디자인이 정해지면 바꾼다.
export const BADGE_SHARE_MESSAGES = {
  title: "내 배지 공유하기",
  targetsLabel: "공유 대상",
  kakao: "카카오톡",
  naver: "네이버",
  save: "저장하기",
  more: "더보기",
  confirm: "공유하기",
  close: "닫기",
  copySuccess: "링크를 복사했어요",
  copyFailure: "링크를 복사하지 못했어요",
  saveFailure: "배지 이미지를 저장하지 못했어요",
} as const;
