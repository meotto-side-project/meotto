export const BOARD_ENDPOINTS = {
  stampsPath: "/api/boards/me/stamps",
  stamps: (page: number, size: number) =>
    `${BOARD_ENDPOINTS.stampsPath}?page=${page}&size=${size}`,
  stampDetail: (stampId: number) => `${BOARD_ENDPOINTS.stampsPath}/${stampId}`,
  topKeywordsPath: "/api/boards/me/top-keywords",
  topKeywords: (limit: number) =>
    `${BOARD_ENDPOINTS.topKeywordsPath}?limit=${limit}`,
  friends: "/api/boards/me/friends",
  badges: "/api/badges/me",
  checkIn: "/api/attendance/check-in",
} as const;
