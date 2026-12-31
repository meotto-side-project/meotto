declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (message: string) => void };
  }
}

export type NativeBridgeMessage =
  | { type: "AUTH_LOGIN_SUCCESS" }
  | { type: "AUTH_LOGOUT" }
  | { type: "PICK_PROFILE_IMAGE" }
  | { type: "REQUEST_PUSH_TOKEN" }
  | {
      type: "REQUEST_SOCIAL_TOKEN";
      payload: { provider: "kakao" | "apple" | "naver" };
    };

export function postToNative(message: NativeBridgeMessage): void {
  if (typeof window === "undefined") {
    return;
  }
  window.ReactNativeWebView?.postMessage(JSON.stringify(message));
}
