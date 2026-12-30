import * as Notifications from "expo-notifications";

import type { NotificationPath } from "@/components/features/webview/constants/paths";
import { resolveNotificationResponsePath } from "@/components/features/webview/utils/notificationResponse";
import { resolveNotificationPath } from "@/components/features/webview/utils/resolveNotificationPath";
import { isFirebaseEnabled } from "@/lib/config/env";
import { loadMessaging } from "@/lib/firebase/loadMessaging";

// 스플래시가 이 조회 때문에 오래 남지 않도록 늦으면 알림 없이 시작한다.
const READ_TIMEOUT_MS = 1500;

async function readExpoPath(): Promise<NotificationPath | null> {
  try {
    const response = await Notifications.getLastNotificationResponseAsync();
    return resolveNotificationResponsePath(response);
  } catch {
    return null;
  } finally {
    // 다음 실행에서 같은 알림으로 다시 이동하지 않게 한다.
    Notifications.clearLastNotificationResponseAsync().catch(() => undefined);
  }
}

async function readFirebasePath(): Promise<NotificationPath | null> {
  if (!isFirebaseEnabled()) {
    return null;
  }
  try {
    const { getInitialNotification, getMessaging } = await loadMessaging();
    const message = await getInitialNotification(getMessaging());
    return resolveNotificationPath(message?.data);
  } catch {
    return null;
  }
}

function timeout(ms: number): Promise<null> {
  return new Promise((resolve) => setTimeout(() => resolve(null), ms));
}

// 종료 상태에서 알림을 눌러 앱이 켜졌을 때의 이동 경로. iOS는 두 라이브러리 중 어느 쪽이 탭을 받을지
// 실기기마다 다를 수 있어 둘 다 읽는다.
export async function readInitialNotificationPath(): Promise<NotificationPath | null> {
  const read = Promise.all([readExpoPath(), readFirebasePath()]).then(
    ([expoPath, firebasePath]) => expoPath ?? firebasePath,
  );
  return Promise.race([read, timeout(READ_TIMEOUT_MS)]);
}
