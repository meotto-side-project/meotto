export const SEND_STAMP_MESSAGES = {
  sheetTitle: "친구",
  searchLabel: "친구 이름 검색",
  compose: "메시지 작성",
  friendListLabel: "친구 목록",
  loading: "불러오는 중이에요.",
  loadFailed: "친구 목록을 불러오지 못했어요.",
  empty: "검색 결과가 없어요.",
  retry: "다시 시도",
  // 임시 문구. friends Plan에서 친구 0명 문구가 확정되면 교체한다.
  noFriends: "아직 친구가 없어요.",
  selectedAnnouncement: (nickname: string) =>
    `${nickname} 선택됨, 메시지 작성 버튼을 사용할 수 있어요.`,
} as const;
