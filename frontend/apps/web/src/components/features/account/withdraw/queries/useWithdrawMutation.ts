import { useMutation } from "@tanstack/react-query";

import { del } from "@/lib/api/client";

import { ACCOUNT_ENDPOINTS } from "../../constants/url";

export const useWithdrawMutation = () =>
  useMutation({
    mutationFn: () => del<void>(ACCOUNT_ENDPOINTS.withdraw),
  });
