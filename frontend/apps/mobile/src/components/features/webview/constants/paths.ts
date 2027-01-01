export const WEB_PATH = {
  home: "/",
  login: "/login",
  onboarding: "/onboarding",
  newLetters: "/new-letters",
} as const;

export type WebPath = (typeof WEB_PATH)[keyof typeof WEB_PATH];

export type NotificationPath =
  typeof WEB_PATH.home | `${typeof WEB_PATH.newLetters}?stampId=${number}`;

export type StartPath = WebPath | NotificationPath;
