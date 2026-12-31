import { PermissionStatus } from "expo";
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

// 묻지 않아서 아직 정하지 않은 상태는 거절이 아니므로, 웹이 거절로 다루지 않게 unavailable로 보낸다.
// 실제로 물었는데 허용하지 않았거나 다시 물을 수 없으면 denied다.
export function toNotAllowedResult(
  permission: NotificationPermissionsStatus,
  requested: boolean,
): PushTokenResultPayload {
  if (requested || !permission.canAskAgain) {
    return { status: "denied" };
  }
  const undetermined = permission.ios
    ? permission.ios.status === IosAuthorizationStatus.NOT_DETERMINED
    : permission.status === PermissionStatus.UNDETERMINED;
  return undetermined ? { status: "unavailable" } : { status: "denied" };
}

export function toPushTokenResult(
  token: string | null | undefined,
): PushTokenResultPayload {
  return token ? { status: "granted", token } : { status: "unavailable" };
}
