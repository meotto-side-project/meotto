import { useMutation, useQueryClient } from "@tanstack/react-query";

import { patch } from "@/lib/api/client";

import { accountQueryKeys } from "../constants/queryKeys";
import { ACCOUNT_ENDPOINTS } from "../constants/url";
import type { UpdateProfileRequest } from "../schemas/account";

export const useUpdateProfileMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: accountQueryKeys.updateProfile(),
    mutationFn: (request: UpdateProfileRequest) =>
      patch<void>(ACCOUNT_ENDPOINTS.profile, request),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.me() }),
  });
};
