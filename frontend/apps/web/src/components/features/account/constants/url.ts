export const ACCOUNT_ENDPOINTS = {
  me: "/api/members/me",
  profile: "/api/members/me/profile",
  profileImage: "/api/members/me/profile-image",
  settings: "/api/members/me/settings",
  sentPraiseVisibility: "/api/members/me/settings/sent-praise-visibility",
  shareLink: "/api/members/me/share-link",
  logout: "/api/auth/logout",
  withdraw: "/api/members/me",
} as const;
