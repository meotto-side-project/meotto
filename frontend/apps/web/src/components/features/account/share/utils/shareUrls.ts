const NAVER_SHARE_ENDPOINT = "https://share.naver.com/web/shareView";

export const getNaverShareUrl = (url: string) =>
  `${NAVER_SHARE_ENDPOINT}?url=${encodeURIComponent(url)}`;
