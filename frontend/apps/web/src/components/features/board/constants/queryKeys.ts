export const boardQueryKeys = {
  all: ["board"] as const,
  stamps: (page: number) => [...boardQueryKeys.all, "stamps", page] as const,
  stampDetail: (stampId: number) =>
    [...boardQueryKeys.all, "stampDetail", stampId] as const,
  topKeywords: (limit: number) =>
    [...boardQueryKeys.all, "topKeywords", limit] as const,
  friends: () => [...boardQueryKeys.all, "friends"] as const,
  badges: () => [...boardQueryKeys.all, "badges"] as const,
};
