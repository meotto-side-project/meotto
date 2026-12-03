export const AUTH_PATHS = {
  kakaoLogin: "/api/auth/kakao",
  appleLogin: "/api/auth/apple",
  naverLogin: "/api/auth/naver",
  reissue: "/api/auth/reissue",
} as const;

export const NO_REISSUE_PATHS: ReadonlySet<string> = new Set(
  Object.values(AUTH_PATHS),
);
