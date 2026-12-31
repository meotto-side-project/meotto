import { useQuery } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import { toBadgeItems } from "../constants/badges";
import { boardQueryKeys } from "../constants/queryKeys";
import { BOARD_ENDPOINTS } from "../constants/url";
import { badgesResponseSchema } from "../schemas/board";

export const useBadgesQuery = () =>
  useQuery({
    queryKey: boardQueryKeys.badges(),
    queryFn: async ({ signal }) =>
      badgesResponseSchema.parse(
        await get<unknown>(BOARD_ENDPOINTS.badges, { signal }),
      ),
    select: toBadgeItems,
    retry: false,
  });
