export const friendQueryKeys = {
  all: ["friends"] as const,
  search: (query: string) => [...friendQueryKeys.all, "search", query] as const,
  list: () => [...friendQueryKeys.all, "list"] as const,
  add: () => [...friendQueryKeys.all, "add"] as const,
  profile: (memberId: number) =>
    [...friendQueryKeys.all, "profile", memberId] as const,
};
