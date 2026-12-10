export const FRIEND_ENDPOINTS = {
  search: (query: string) =>
    `/api/friends/search?query=${encodeURIComponent(query)}`,
  add: "/api/friends",
  list: "/api/friends",
  profile: (memberId: number) => `/api/friends/${memberId}`,
} as const;
