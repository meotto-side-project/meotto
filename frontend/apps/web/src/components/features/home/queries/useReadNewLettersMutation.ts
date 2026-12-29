import { useMutation, useQueryClient } from "@tanstack/react-query";

import { post } from "@/lib/api/client";

import { homeQueryKeys } from "../constants/queryKeys";
import { HOME_ENDPOINTS } from "../constants/url";
import { type ReadNewLettersRequest } from "../schemas/home";

export const useReadNewLettersMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<void, Error, ReadNewLettersRequest>({
    mutationFn: (request) => post<void>(HOME_ENDPOINTS.readNewLetters, request),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: homeQueryKeys.all });
    },
  });
};
