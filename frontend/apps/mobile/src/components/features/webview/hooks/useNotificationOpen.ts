import * as Notifications from "expo-notifications";
import { useEffect, useEffectEvent } from "react";

import type { NotificationPath } from "@/components/features/webview/constants/paths";
import { resolveNotificationResponsePath } from "@/components/features/webview/utils/notificationResponse";
import { createRecentKeyDeduper } from "@/components/features/webview/utils/recentKeyDeduper";
import { resolveNotificationPath } from "@/components/features/webview/utils/resolveNotificationPath";
import { isFirebaseEnabled } from "@/lib/config/env";
import { loadMessaging } from "@/lib/firebase/loadMessaging";

// 한 번의 탭이 expo-notifications와 RNFB 양쪽에서 올 수 있어 짧은 시간 안의 같은 경로는 한 번만 처리한다.
export const NOTIFICATION_OPEN_DEDUPE_MS = 3000;

// 앱이 백그라운드에 있을 때 알림을 눌러 돌아온 경우를 받는다. 종료 상태 탭은 readInitialNotificationPath가 맡는다.
export function useNotificationOpen(
  onOpen: (path: NotificationPath) => void,
  initialPath: string,
): void {
  const handleOpen = useEffectEvent((path: NotificationPath) => {
    onOpen(path);
  });

  useEffect(() => {
    const deduper = createRecentKeyDeduper(NOTIFICATION_OPEN_DEDUPE_MS);
    // 시작 경로를 이미 열고 있으므로 같은 탭이 리스너로 한 번 더 와도 다시 이동하지 않는다.
    deduper.accept(initialPath, Date.now());

    const open = (path: NotificationPath | null) => {
      if (path && deduper.accept(path, Date.now())) {
        handleOpen(path);
      }
    };

    const expoSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        open(resolveNotificationResponsePath(response));
      });

    let active = true;
    let unsubscribeFirebase: (() => void) | null = null;
    if (isFirebaseEnabled()) {
      loadMessaging()
        .then(({ getMessaging, onNotificationOpenedApp }) => {
          const unsubscribe = onNotificationOpenedApp(
            getMessaging(),
            (message) => {
              open(resolveNotificationPath(message.data));
            },
          );
          if (active) {
            unsubscribeFirebase = unsubscribe;
          } else {
            unsubscribe();
          }
        })
        .catch(() => undefined);
    }

    return () => {
      active = false;
      expoSubscription.remove();
      unsubscribeFirebase?.();
    };
  }, [initialPath]);
}
