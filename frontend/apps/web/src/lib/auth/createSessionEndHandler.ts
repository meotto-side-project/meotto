import { notifyNativeLogout } from "@/lib/bridge/notifyNativeLogout";

interface SessionEndOptions {
  loginPath: string;
  getPathname: () => string;
  replace: (path: string) => void;
  clearCache: () => void;
}

export interface SessionEndHandler {
  endSession: () => void;
  onNavigated: () => void;
}

export function createSessionEndHandler({
  loginPath,
  getPathname,
  replace,
  clearCache,
}: SessionEndOptions): SessionEndHandler {
  let redirecting = false;

  return {
    endSession() {
      notifyNativeLogout();
      if (getPathname() === loginPath) {
        clearCache();
        return;
      }
      if (redirecting) return;
      redirecting = true;
      replace(loginPath);
    },
    // 떠나는 화면의 쿼리가 비워진 캐시를 다시 채우려 요청하지 않도록, 화면이 바뀐 뒤에 캐시를 비운다.
    onNavigated() {
      if (!redirecting) return;
      redirecting = false;
      clearCache();
    },
  };
}
