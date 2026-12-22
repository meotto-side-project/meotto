import { useQuery } from "@tanstack/react-query";

import { get } from "@/lib/api/client";
import { friendQueryKeys } from "@/lib/friends/constants/queryKeys";
import { FRIEND_ENDPOINTS } from "@/lib/friends/constants/url";
import { friendProfileResponseSchema } from "@/lib/friends/schemas/friends";

export const useFriendProfileQuery = (memberId: number) =>
  useQuery({
    queryKey: friendQueryKeys.profile(memberId),
    queryFn: async ({ signal }) =>
      friendProfileResponseSchema.parse(
        await get<unknown>(FRIEND_ENDPOINTS.profile(memberId), { signal }),
      ),
    retry: false,
  });
