import { useMutation } from "@tanstack/react-query";

import { del } from "@/lib/api/client";

import { notificationQueryKeys } from "../constants/queryKeys";
import { NOTIFICATION_ENDPOINTS } from "../constants/url";

export const useUnregisterFcmTokenMutation = () =>
  useMutation<void, Error, void>({
    mutationKey: notificationQueryKeys.unregisterFcmToken(),
    mutationFn: () => del<void>(NOTIFICATION_ENDPOINTS.fcmToken),
  });
