// 앱스토어 URL은 출시 전까지 확정되지 않아 환경 변수로 받는다. 비어 있으면 null이다.
export const getAppStoreUrl = () =>
  process.env.NEXT_PUBLIC_APP_STORE_URL?.trim() || null;
