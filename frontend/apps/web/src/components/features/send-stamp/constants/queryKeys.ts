export const stampQueryKeys = {
  all: ["stamps"] as const,
  send: () => [...stampQueryKeys.all, "send"] as const,
};
