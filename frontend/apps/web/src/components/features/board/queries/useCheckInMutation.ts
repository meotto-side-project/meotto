import { useMutation } from "@tanstack/react-query";

import { post } from "@/lib/api/client";

import { BOARD_ENDPOINTS } from "../constants/url";

export const useCheckInMutation = () =>
  useMutation<void, Error, void>({
    mutationFn: () => post<void>(BOARD_ENDPOINTS.checkIn),
    retry: false,
  });
