export const accountQueryKeys = {
  all: ["account"] as const,
  me: () => [...accountQueryKeys.all, "me"] as const,
  updateProfile: () => [...accountQueryKeys.all, "update-profile"] as const,
  shareLink: () => [...accountQueryKeys.all, "share-link"] as const,
  logout: () => [...accountQueryKeys.all, "logout"] as const,
};
