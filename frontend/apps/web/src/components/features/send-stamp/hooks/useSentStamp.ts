import { useMemo, useSyncExternalStore } from "react";

import type { SentStamp } from "../schemas/sentStamp";
import { parseSentStamp, readRawSentStamp } from "../utils/sentStampStorage";

const subscribe = () => () => {};

// 서버 단건 조회(GET /api/stamps/{id}) 계약이 정해지면 이 훅만 쿼리로 바꾼다.
// undefined는 아직 읽기 전(서버 렌더), null은 값이 없거나 형식이 맞지 않음이다.
export const useSentStamp = (
  id: number | null,
): SentStamp | null | undefined => {
  const raw = useSyncExternalStore(
    subscribe,
    () => (id === null ? null : readRawSentStamp(id)),
    () => undefined,
  );

  return useMemo(() => {
    if (raw === undefined) {
      return undefined;
    }
    return raw === null || id === null ? null : parseSentStamp(raw, id);
  }, [raw, id]);
};
