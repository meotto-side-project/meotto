import { useQuery } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import { accountQueryKeys } from "../constants/queryKeys";
import { ACCOUNT_ENDPOINTS } from "../constants/url";
import { type MemberResponse, memberResponseSchema } from "../schemas/account";

const getMe = async (): Promise<MemberResponse> => {
  const response = await get<unknown>(ACCOUNT_ENDPOINTS.me);

  return memberResponseSchema.parse(response);
};

export const useMeQuery = () =>
  useQuery({
    queryKey: accountQueryKeys.me(),
    queryFn: getMe,
  });
