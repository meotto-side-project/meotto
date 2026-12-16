// 전송 API(C-1) 에러 이름. SHARE_LINK_*는 share-link/constants/errorNames를 쓴다.
export const STAMP_ERROR_NAMES = {
  invalidSenderContext: "INVALID_SENDER_CONTEXT",
  friendNotFound: "FRIEND_NOT_FOUND",
  emptyContent: "EMPTY_CONTENT",
  invalidKeyword: "INVALID_KEYWORD",
} as const;
