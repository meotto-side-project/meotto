// send-stamp Plan T-F24-02에서 확정한 비회원 토마토 보내기 경로다.
export const SHARE_LINK_ROUTES = {
  sendStamp: (token: string) =>
    `/send-stamp/guest/${encodeURIComponent(token)}`,
} as const;
