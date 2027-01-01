import { createContext, useContext } from "react";

export interface PushTokenControl {
  /** 새 토큰 등록을 막고, 이미 보낸 등록이 끝나기를 제한 시간까지 기다린다. */
  pause: () => Promise<void>;
  /** pause에 더해 서버에 저장된 토큰을 해제한다. */
  release: () => Promise<void>;
  /**
   * pause나 release를 부른 쪽이 작업이 끝나면 꼭 한 번 부른다. 세션이 끝났으면 계속 막아 두고,
   * 세션이 남았으면 막은 것을 풀고 최신 토큰을 다시 등록한다.
   */
  settle: (sessionEnded: boolean) => void;
}

// 푸시 토큰은 부가 기능이라 Provider 없이 그려도 로그아웃과 탈퇴는 그대로 동작해야 한다.
export const PushTokenControlContext = createContext<PushTokenControl>({
  pause: () => Promise.resolve(),
  release: () => Promise.resolve(),
  settle: () => undefined,
});

export const usePushTokenControl = (): PushTokenControl =>
  useContext(PushTokenControlContext);
