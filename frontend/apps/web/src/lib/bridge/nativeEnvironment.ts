export const isInNativeApp = (): boolean =>
  typeof window !== "undefined" && window.ReactNativeWebView !== undefined;

export const isAndroidNativeApp = (): boolean =>
  isInNativeApp() && /Android/i.test(window.navigator.userAgent);
