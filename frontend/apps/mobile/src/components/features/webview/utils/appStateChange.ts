import type { AppStateStatus } from "react-native";

// iOS 권한 창은 active → inactive → active를 만든다. 이때마다 다시 보내면 안 되므로
// 실제로 앱을 떠났다 돌아온 background → active만 복귀로 본다.
export function shouldResendOnAppStateChange(
  previous: string | null | undefined,
  next: AppStateStatus,
): boolean {
  return previous === "background" && next === "active";
}
