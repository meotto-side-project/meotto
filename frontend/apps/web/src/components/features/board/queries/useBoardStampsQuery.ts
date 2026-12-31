import { useQuery } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import {
  BOARD_PAGE_SIZE,
  BOARD_STAMPS_STALE_TIME_MS,
} from "../constants/board";
import { boardQueryKeys } from "../constants/queryKeys";
import { BOARD_ENDPOINTS } from "../constants/url";
import { boardStampsResponseSchema } from "../schemas/board";

export const useBoardStampsQuery = (page = 0) =>
  useQuery({
    queryKey: boardQueryKeys.stamps(page),
    queryFn: async ({ signal }) =>
      boardStampsResponseSchema.parse(
        await get<unknown>(BOARD_ENDPOINTS.stamps(page, BOARD_PAGE_SIZE), {
          signal,
        }),
      ),
    staleTime: BOARD_STAMPS_STALE_TIME_MS,
    retry: false,
  });
