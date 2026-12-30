import {
  IosAuthorizationStatus,
  type NotificationPermissionsStatus,
} from "expo-notifications";

import type { PushTokenResultPayload } from "@/components/features/webview/schemas/bridge";

const IOS_ALLOWED_STATUSES: readonly IosAuthorizationStatus[] = [
  IosAuthorizationStatus.AUTHORIZED,
  IosAuthorizationStatus.PROVISIONAL,
  IosAuthorizationStatus.EPHEMERAL,
];

// iOS는 임시 허용(PROVISIONAL)도 granted가 false로 오므로 ios.status로 판단한다.
export function isPushPermissionAllowed(
  permission: NotificationPermissionsStatus,
): boolean {
  if (permission.ios) {
    return IOS_ALLOWED_STATUSES.includes(permission.ios.status);
  }
  return permission.granted;
}

export function shouldRequestPushPermission(
  permission: NotificationPermissionsStatus,
  prompt: boolean,
): boolean {
  return (
    prompt && permission.canAskAgain && !isPushPermissionAllowed(permission)
  );
}

export function toPushTokenResult(
  token: string | null | undefined,
): PushTokenResultPayload {
  return token ? { status: "granted", token } : { status: "unavailable" };
}
