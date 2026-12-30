import { useMutation } from "@tanstack/react-query";

import { post } from "@/lib/api/client";

import { notificationQueryKeys } from "../constants/queryKeys";
import { NOTIFICATION_ENDPOINTS } from "../constants/url";
import { type RegisterFcmTokenRequest } from "../schemas/notification";

export const useRegisterFcmTokenMutation = () =>
  useMutation<void, Error, RegisterFcmTokenRequest>({
    mutationKey: notificationQueryKeys.registerFcmToken(),
    mutationFn: (request) =>
      post<void>(NOTIFICATION_ENDPOINTS.fcmToken, request),
  });
