import { useQuery } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import { boardQueryKeys } from "../constants/queryKeys";
import { BOARD_ENDPOINTS } from "../constants/url";
import { boardFriendsResponseSchema } from "../schemas/board";

export const useBoardFriendsQuery = () =>
  useQuery({
    queryKey: boardQueryKeys.friends(),
    queryFn: async ({ signal }) =>
      boardFriendsResponseSchema.parse(
        await get<unknown>(BOARD_ENDPOINTS.friends, { signal }),
      ),
    retry: false,
  });
