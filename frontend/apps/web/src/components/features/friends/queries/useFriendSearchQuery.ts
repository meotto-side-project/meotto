import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import { friendQueryKeys } from "../constants/queryKeys";
import { FRIEND_ENDPOINTS } from "../constants/url";
import {
  type FriendSearchResponse,
  friendSearchResponseSchema,
} from "../schemas/friends";

const getFriendSearch = async (
  query: string,
): Promise<FriendSearchResponse> => {
  const response = await get<unknown>(FRIEND_ENDPOINTS.search(query));

  return friendSearchResponseSchema.parse(response);
};

export const useFriendSearchQuery = (query: string) => {
  const trimmedQuery = query.trim();

  return useQuery({
    queryKey: friendQueryKeys.search(trimmedQuery),
    queryFn: () => getFriendSearch(trimmedQuery),
    enabled: trimmedQuery !== "",
    placeholderData: keepPreviousData,
  });
};
