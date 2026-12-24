export const FRIEND_MESSAGES = {
  cannotAddSelf: "자기 자신은 친구로 추가할 수 없어요.",
  memberNotFound: "존재하지 않는 회원이에요.",
  serverError: "잠시 후 다시 시도해 주세요.",
} as const;

export const FRIEND_SEARCH_MESSAGES = {
  loading: "검색 중이에요.",
  empty: "검색 결과가 없습니다.",
  recommended: "추천 친구",
  failed: "검색하지 못했어요.",
  retry: "다시 시도",
} as const;

export const FRIEND_PROFILE_MESSAGES = {
  back: "뒤로가기",
  loading: "프로필을 불러오고 있어요.",
  retry: "다시 시도",
  sendTomato: "토마토 보내기",
  addFriend: "친구 추가하기",
} as const;
