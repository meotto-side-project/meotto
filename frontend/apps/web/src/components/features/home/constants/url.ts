export const HOME_ENDPOINTS = {
  status: "/api/home",
  newLetters: "/api/home/new-letters",
  readNewLetters: "/api/home/new-letters/read",
  guestPath: "/api/home/guest",
  guest: (token: string) =>
    `${HOME_ENDPOINTS.guestPath}?token=${encodeURIComponent(token)}`,
} as const;
