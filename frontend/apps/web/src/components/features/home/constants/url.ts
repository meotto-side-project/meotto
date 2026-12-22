export const HOME_ENDPOINTS = {
  status: "/api/home",
  newLetters: "/api/home/new-letters",
  readNewLetters: "/api/home/new-letters/read",
  guest: (token: string) =>
    `/api/home/guest?token=${encodeURIComponent(token)}`,
} as const;
