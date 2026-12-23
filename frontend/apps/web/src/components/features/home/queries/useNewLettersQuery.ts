import { useQuery } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import { homeQueryKeys } from "../constants/queryKeys";
import { HOME_ENDPOINTS } from "../constants/url";
import { newLettersResponseSchema } from "../schemas/home";

export const useNewLettersQuery = () =>
  useQuery({
    queryKey: homeQueryKeys.newLetters(),
    queryFn: async ({ signal }) =>
      newLettersResponseSchema.parse(
        await get<unknown>(HOME_ENDPOINTS.newLetters, { signal }),
      ),
    retry: false,
    refetchOnWindowFocus: false,
  });
