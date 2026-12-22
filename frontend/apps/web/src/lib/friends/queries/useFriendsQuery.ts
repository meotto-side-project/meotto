import { useQuery } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import { friendQueryKeys } from "../constants/queryKeys";
import { FRIEND_ENDPOINTS } from "../constants/url";
import { friendListResponseSchema } from "../schemas/friends";

export const useFriendsQuery = () =>
  useQuery({
    queryKey: friendQueryKeys.list(),
    queryFn: async ({ signal }) =>
      friendListResponseSchema.parse(
        await get<unknown>(FRIEND_ENDPOINTS.list, { signal }),
      ),
    retry: false,
  });
