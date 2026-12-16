import { useSyncExternalStore } from "react";

import { isIosNativeApp } from "@/lib/bridge/nativeEnvironment";

const subscribe = () => () => {};

// 웹 Apple 로그인(T-F03-19)이 들어오기 전까지는 iOS 앱에서만 Apple 버튼을 보여준다.
// 서버와 하이드레이션 첫 렌더는 false로 맞추고, 하이드레이션 뒤 실제 환경 값으로 다시 그린다.
export const useIsAppleLoginAvailable = (): boolean =>
  useSyncExternalStore(subscribe, isIosNativeApp, () => false);
