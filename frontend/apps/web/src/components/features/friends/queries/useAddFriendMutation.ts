import { useMutation, useQueryClient } from "@tanstack/react-query";

import { post } from "@/lib/api/client";

import { friendQueryKeys } from "../constants/queryKeys";
import { FRIEND_ENDPOINTS } from "../constants/url";
import type { AddFriendRequest } from "../schemas/friends";

export const useAddFriendMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: friendQueryKeys.add(),
    mutationFn: (request: AddFriendRequest) =>
      post<void>(FRIEND_ENDPOINTS.add, request),
    onSuccess: () => {
      // 다시 불러오기를 기다리면 네트워크가 끊겼을 때 버튼이 처리 중으로 남으므로 뒤에서 돌린다.
      void queryClient.invalidateQueries({ queryKey: friendQueryKeys.all });
    },
  });
};
