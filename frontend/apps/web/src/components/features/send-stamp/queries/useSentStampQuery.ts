import { useQuery } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/ApiError";
import { get } from "@/lib/api/client";

import { STAMP_ERROR_NAMES } from "../constants/errorNames";
import { stampQueryKeys } from "../constants/queryKeys";
import { STAMP_ENDPOINTS } from "../constants/url";
import {
  type SentStamp,
  sentStampSchema,
  type StampSender,
} from "../schemas/sentStamp";
import { readSentStampViewKey } from "../utils/sentStampStorage";

// null은 보여 줄 수 없는 편지다. 404를 오류로 던지면 앱 기본 재시도를 다 거친 뒤에야 홈으로 보내므로 값으로 돌려준다.
const getSentStamp = async (
  id: number,
  sender: StampSender,
  signal: AbortSignal,
): Promise<SentStamp | null> => {
  const viewKey = sender === "guest" ? readSentStampViewKey(id) : undefined;
  if (viewKey === null) {
    return null;
  }
  try {
    return sentStampSchema.parse(
      await get<unknown>(STAMP_ENDPOINTS.detail(id, viewKey), { signal }),
    );
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.code === STAMP_ERROR_NAMES.stampNotFound
    ) {
      return null;
    }
    throw error;
  }
};

interface UseSentStampQueryOptions {
  id: number | null;
  sender: StampSender;
  enabled: boolean;
}

export const useSentStampQuery = ({
  id,
  sender,
  enabled,
}: UseSentStampQueryOptions) =>
  useQuery({
    queryKey: stampQueryKeys.sent(sender, id),
    queryFn: ({ signal }) =>
      id === null ? null : getSentStamp(id, sender, signal),
    enabled: enabled && id !== null,
    // 조회 API는 비로그인도 허용해 로그인이 만료되면 401이 아니라 404를 준다. 다시 조회하면 보고 있던
    // 편지가 사라지므로 막는다. null은 로그인하고 다시 열면 달라질 수 있어 매번 새로 조회한다.
    staleTime: ({ state }) => (state.data ? Infinity : 0),
  });
