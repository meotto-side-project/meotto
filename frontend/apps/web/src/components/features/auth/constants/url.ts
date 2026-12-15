import { AUTH_PATHS } from "@/lib/api/authPaths";

export const AUTH_ENDPOINTS = {
  kakaoLogin: AUTH_PATHS.kakaoLogin,
  appleLogin: AUTH_PATHS.appleLogin,
  naverLogin: AUTH_PATHS.naverLogin,
  socialAuthorize: (provider: "kakao" | "naver") =>
    `/api/auth/${provider}/authorize`,
  reissue: AUTH_PATHS.reissue,
  handleSuggestion: "/api/members/handle-suggestion",
  signupProfile: "/api/members/me/signup-profile",
  me: "/api/members/me",
} as const;
