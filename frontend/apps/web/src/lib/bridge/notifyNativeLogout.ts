import { postToNative } from "./postToNative";

export function notifyNativeLogout(): void {
  postToNative({ type: "AUTH_LOGOUT" });
}
