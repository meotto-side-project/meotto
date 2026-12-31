import { useQuery } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import { boardQueryKeys } from "../constants/queryKeys";
import { BOARD_ENDPOINTS } from "../constants/url";
import { boardStampDetailSchema } from "../schemas/board";

export const useBoardStampDetailQuery = (stampId: number) =>
  useQuery({
    queryKey: boardQueryKeys.stampDetail(stampId),
    queryFn: async ({ signal }) =>
      boardStampDetailSchema.parse(
        await get<unknown>(BOARD_ENDPOINTS.stampDetail(stampId), { signal }),
      ),
    retry: false,
  });
