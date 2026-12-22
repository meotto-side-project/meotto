export const homeQueryKeys = {
  all: ["home"] as const,
  status: () => [...homeQueryKeys.all, "status"] as const,
  newLetters: () => [...homeQueryKeys.all, "newLetters"] as const,
  guest: (token: string) => [...homeQueryKeys.all, "guest", token] as const,
};
