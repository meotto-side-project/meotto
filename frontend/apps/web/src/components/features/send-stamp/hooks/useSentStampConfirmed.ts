import { useEffect, useState, useSyncExternalStore } from "react";

import { isSentStampConfirmed } from "../utils/sentStampStorage";

const subscribe = () => () => {};

// 이 탭에서 이미 확인하고 떠난 편지인지 알려 준다. undefined는 아직 읽기 전(서버 렌더)이다.
export const useSentStampConfirmed = (
  id: number | null,
): boolean | undefined => {
  const stored = useSyncExternalStore(
    subscribe,
    () => id !== null && isSentStampConfirmed(id),
    () => undefined,
  );
  // 확인이나 뒤로가기로 표시를 남긴 뒤 다시 그려져도, 이동이 끝날 때까지 카드를 유지하도록 처음 읽은 값을 쓴다.
  const [confirmed, setConfirmed] = useState<boolean | undefined>(stored);
  if (confirmed === undefined && stored !== undefined) {
    setConfirmed(stored);
  }

  // Next는 떠난 화면을 Activity로 숨겨 상태째 남겨 둔다. 숨겨질 때(effect 정리) 표시를 다시 읽어 두어야
  // 앞으로 가기 등으로 다시 보일 때 남은 카드가 보이지 않는다.
  useEffect(() => {
    if (id === null) {
      return;
    }
    return () => setConfirmed(isSentStampConfirmed(id));
  }, [id]);

  return confirmed;
};
