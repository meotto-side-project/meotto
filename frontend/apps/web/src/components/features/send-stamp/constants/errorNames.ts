// 전송(C-1)과 보낸 토마토 단건 조회(C-2) API 에러 이름. SHARE_LINK_*는 BE ShareLinkErrorCode를 재사용한 값이다.
// feature끼리 import하지 않도록 share-link/constants/errorNames와 같은 값을 여기에도 둔다.
export const STAMP_ERROR_NAMES = {
  invalidSenderContext: "INVALID_SENDER_CONTEXT",
  friendNotFound: "FRIEND_NOT_FOUND",
  emptyContent: "EMPTY_CONTENT",
  invalidKeyword: "INVALID_KEYWORD",
  shareLinkNotFound: "SHARE_LINK_NOT_FOUND",
  shareLinkInvalid: "SHARE_LINK_INVALID",
  stampNotFound: "STAMP_NOT_FOUND",
} as const;
