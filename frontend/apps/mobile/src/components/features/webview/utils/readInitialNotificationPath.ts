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

// 종료 상태에서 알림을 눌러 앱이 켜졌을 때의 이동 경로. iOS는 두 라이브러리 중 어느 쪽이 탭을 받을지
// 실기기마다 다를 수 있어 둘 다 읽고 expo 쪽을 먼저 쓴다. 기한이 지나면 그때까지 받은 경로로 시작한다.
export function readInitialNotificationPath(): Promise<NotificationPath | null> {
  // undefined는 아직 읽는 중이다.
  let expoPath: NotificationPath | null | undefined;
  let firebasePath: NotificationPath | null | undefined;

  return new Promise((resolve) => {
    let settled = false;
    const settle = (path: NotificationPath | null) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolve(path);
    };

    const settleIfDecided = () => {
      if (expoPath) {
        settle(expoPath);
      } else if (expoPath === null && firebasePath !== undefined) {
        settle(firebasePath);
      }
    };

    const timer = setTimeout(() => {
      settle(expoPath ?? firebasePath ?? null);
    }, READ_TIMEOUT_MS);

    void readExpoPath().then((path) => {
      expoPath = path;
      settleIfDecided();
    });
    void readFirebasePath().then((path) => {
      firebasePath = path;
      settleIfDecided();
    });
  });
}
