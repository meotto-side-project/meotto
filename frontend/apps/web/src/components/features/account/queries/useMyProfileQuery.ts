import { useQuery } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import { accountQueryKeys } from "../constants/queryKeys";
import { ACCOUNT_ENDPOINTS } from "../constants/url";
import { memberResponseSchema } from "../schemas/account";

export const useMyProfileQuery = () =>
  useQuery({
    queryKey: accountQueryKeys.me(),
    queryFn: async ({ signal }) =>
      memberResponseSchema.parse(
        await get<unknown>(ACCOUNT_ENDPOINTS.me, { signal }),
      ),
  });
