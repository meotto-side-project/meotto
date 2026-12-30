import { useEffect, useState } from "react";

import type { NotificationPath } from "@/components/features/webview/constants/paths";
import { readInitialNotificationPath } from "@/components/features/webview/utils/readInitialNotificationPath";

type InitialNotificationPathState =
  { ready: false } | { ready: true; path: NotificationPath | null };

export function useInitialNotificationPath(): InitialNotificationPathState {
  const [state, setState] = useState<InitialNotificationPathState>({
    ready: false,
  });

  useEffect(() => {
    let active = true;
    readInitialNotificationPath().then((path) => {
      if (active) {
        setState({ ready: true, path });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
