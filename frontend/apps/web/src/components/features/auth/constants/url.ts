import { AUTH_PATHS } from "@/lib/api/authPaths";

export const AUTH_ENDPOINTS = {
  kakaoLogin: AUTH_PATHS.kakaoLogin,
  appleLogin: AUTH_PATHS.appleLogin,
  reissue: AUTH_PATHS.reissue,
  handleSuggestion: "/api/members/handle-suggestion",
  signupProfile: "/api/members/me/signup-profile",
  me: "/api/members/me",
  profileImage: "/api/members/me/profile-image",
} as const;
