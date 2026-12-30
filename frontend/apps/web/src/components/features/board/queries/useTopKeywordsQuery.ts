import { useQuery } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import { BOARD_TOP_KEYWORDS_LIMIT } from "../constants/board";
import { boardQueryKeys } from "../constants/queryKeys";
import { BOARD_ENDPOINTS } from "../constants/url";
import { topKeywordsResponseSchema } from "../schemas/board";

export const useTopKeywordsQuery = (limit = BOARD_TOP_KEYWORDS_LIMIT) =>
  useQuery({
    queryKey: boardQueryKeys.topKeywords(limit),
    queryFn: async ({ signal }) =>
      topKeywordsResponseSchema.parse(
        await get<unknown>(BOARD_ENDPOINTS.topKeywords(limit), { signal }),
      ),
    retry: false,
  });
