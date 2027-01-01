import * as Device from "expo-device";
import {
  AndroidImportance,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
} from "expo-notifications";
import { Platform } from "react-native";

import type { PushTokenResultPayload } from "@/components/features/webview/schemas/bridge";
import {
  isPushPermissionAllowed,
  shouldRequestPushPermission,
  toNotAllowedResult,
  toPushTokenResult,
} from "@/components/features/webview/utils/pushTokenResult";
import { isFirebaseEnabled } from "@/lib/config/env";
import { loadMessaging } from "@/lib/firebase/loadMessaging";

// app.config.ts의 expo-notifications defaultChannel, firebase.json의 messaging_android_notification_channel_id와
// 같은 이름이어야 FCM 알림이 이 채널로 가고 Android 매니페스트 병합이 충돌하지 않는다.
export const DEFAULT_NOTIFICATION_CHANNEL_ID = "default";

type RequestPushTokenOptions = {
  prompt: boolean;
};

export async function requestPushToken({
  prompt,
}: RequestPushTokenOptions): Promise<PushTokenResultPayload> {
  if (!isFirebaseEnabled() || !Device.isDevice) {
    return { status: "unavailable" };
  }

  try {
    // Android 13+는 채널이 하나라도 있어야 권한 창이 뜬다.
    if (Platform.OS === "android") {
      await setNotificationChannelAsync(DEFAULT_NOTIFICATION_CHANNEL_ID, {
        name: "알림",
        importance: AndroidImportance.DEFAULT,
      });
    }

    let permission = await getPermissionsAsync();
    const requested = shouldRequestPushPermission(permission, prompt);
    if (requested) {
      permission = await requestPermissionsAsync();
    }
    if (!isPushPermissionAllowed(permission)) {
      return toNotAllowedResult(permission, requested);
    }
  } catch {
    return { status: "unavailable" };
  }

  // expo-notifications의 기기 토큰은 iOS에서 APNs 토큰이라 서버(Firebase Admin)가 쓸 수 없어 RNFB로 받는다.
  try {
    const { getMessaging, getToken } = await loadMessaging();
    return toPushTokenResult(await getToken(getMessaging()));
  } catch {
    return { status: "unavailable" };
  }
}
