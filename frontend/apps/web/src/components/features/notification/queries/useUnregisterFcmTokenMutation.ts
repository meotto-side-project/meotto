import { useMutation } from "@tanstack/react-query";

import { del } from "@/lib/api/client";

import { notificationQueryKeys } from "../constants/queryKeys";
import { NOTIFICATION_ENDPOINTS } from "../constants/url";

export const useUnregisterFcmTokenMutation = () =>
  useMutation<void, Error, AbortSignal | void>({
    mutationKey: notificationQueryKeys.unregisterFcmToken(),
    mutationFn: (signal) =>
      del<void>(NOTIFICATION_ENDPOINTS.fcmToken, {
        signal: signal ?? undefined,
      }),
  });
