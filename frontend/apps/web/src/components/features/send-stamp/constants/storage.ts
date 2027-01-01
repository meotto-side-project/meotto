export const SENT_STAMP_STORAGE_KEYS = {
  viewKey: (id: number) => `meotto:sent-stamp-view-key:${id}`,
  confirmed: (id: number) => `meotto:sent-stamp-confirmed:${id}`,
} as const;
