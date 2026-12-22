export const isInNativeApp = (): boolean =>
  typeof window !== "undefined" && window.ReactNativeWebView !== undefined;

export const isIosNativeApp = (): boolean =>
  isInNativeApp() && !/Android/i.test(window.navigator.userAgent);

export const isAndroidNativeApp = (): boolean =>
  isInNativeApp() && /Android/i.test(window.navigator.userAgent);
