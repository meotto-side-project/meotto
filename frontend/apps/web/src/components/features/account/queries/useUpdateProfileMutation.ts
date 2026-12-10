import { useMutation, useQueryClient } from "@tanstack/react-query";

import { patch } from "@/lib/api/client";

import { accountQueryKeys } from "../constants/queryKeys";
import { ACCOUNT_ENDPOINTS } from "../constants/url";
import type { MemberResponse, UpdateProfileRequest } from "../schemas/account";

export const useUpdateProfileMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: accountQueryKeys.updateProfile(),
    mutationFn: (request: UpdateProfileRequest) =>
      patch<void>(ACCOUNT_ENDPOINTS.profile, request),
    onSuccess: (_, request) => {
      // 다시 불러오기가 실패해도 저장한 값이 보이도록 보낸 필드를 캐시에 먼저 반영한다.
      queryClient.setQueryData<MemberResponse>(accountQueryKeys.me(), (prev) =>
        prev ? { ...prev, ...request } : prev,
      );
      // 다시 불러오기를 기다리면 네트워크가 끊겼을 때 저장이 끝나지 않은 채 남으므로 뒤에서 돌린다.
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.me() });
    },
  });
};
