import {
  DEFAULT_ACTION_IDENTIFIER,
  type NotificationResponse,
} from "expo-notifications";

import type { NotificationPath } from "@/components/features/webview/constants/paths";
import { resolveFirstNotificationPath } from "@/components/features/webview/utils/resolveNotificationPath";

// Android 원격 알림은 content.data가 비어 있고 trigger.remoteMessage.data에만 값이 있을 수 있다.
export function resolveNotificationResponsePath(
  response: NotificationResponse | null,
): NotificationPath | null {
  if (!response || response.actionIdentifier !== DEFAULT_ACTION_IDENTIFIER) {
    return null;
  }
  const { content, trigger } = response.notification.request;
  const remoteData =
    trigger && "remoteMessage" in trigger
      ? trigger.remoteMessage?.data
      : undefined;
  return resolveFirstNotificationPath([content.data, remoteData]);
}
