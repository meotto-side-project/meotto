import { useSyncExternalStore } from "react";

import { isAndroidNativeApp } from "@/lib/bridge/nativeEnvironment";

const subscribe = () => () => {};

// 서버와 하이드레이션 첫 렌더는 false로 맞추고, 하이드레이션 뒤 실제 환경 값으로 다시 그린다.
export const useIsAndroidApp = (): boolean =>
  useSyncExternalStore(subscribe, isAndroidNativeApp, () => false);
