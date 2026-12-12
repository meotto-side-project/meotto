import { useMutation } from "@tanstack/react-query";

import { post } from "@/lib/api/client";

import { accountQueryKeys } from "../constants/queryKeys";
import { ACCOUNT_ENDPOINTS } from "../constants/url";

export const useLogoutMutation = () =>
  useMutation({
    mutationKey: accountQueryKeys.logout(),
    mutationFn: () => post<void>(ACCOUNT_ENDPOINTS.logout),
  });
