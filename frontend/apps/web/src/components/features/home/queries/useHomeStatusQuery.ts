import { useQuery } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import { homeQueryKeys } from "../constants/queryKeys";
import { HOME_ENDPOINTS } from "../constants/url";
import { homeStatusResponseSchema } from "../schemas/home";

export const useHomeStatusQuery = () =>
  useQuery({
    queryKey: homeQueryKeys.status(),
    queryFn: async ({ signal }) =>
      homeStatusResponseSchema.parse(
        await get<unknown>(HOME_ENDPOINTS.status, { signal }),
      ),
    retry: false,
  });
