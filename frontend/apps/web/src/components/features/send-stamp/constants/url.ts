export const STAMP_ENDPOINTS = {
  send: "/api/stamps",
  detail: (id: number, viewKey?: string) => {
    const path = `${STAMP_ENDPOINTS.send}/${id}`;
    return viewKey === undefined
      ? path
      : `${path}?viewKey=${encodeURIComponent(viewKey)}`;
  },
} as const;
