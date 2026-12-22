import { afterEach, expect, test, vi } from "vitest";

import {
  isAndroidNativeApp,
  isInNativeApp,
  isIosNativeApp,
} from "./nativeEnvironment";

const ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36";
const IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";

afterEach(() => {
  delete window.ReactNativeWebView;
  vi.restoreAllMocks();
});

test("웹뷰 브리지가 있으면 앱 안으로 본다", () => {
  window.ReactNativeWebView = { postMessage: vi.fn() };

  expect(isInNativeApp()).toBe(true);
});

test("웹뷰 브리지가 없으면 앱 밖으로 본다", () => {
  expect(isInNativeApp()).toBe(false);
});

test("앱 안이고 Android User-Agent면 Android 앱으로 본다", () => {
  window.ReactNativeWebView = { postMessage: vi.fn() };
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(ANDROID_UA);

  expect(isAndroidNativeApp()).toBe(true);
});

test("앱 안이어도 iOS User-Agent면 Android 앱이 아니다", () => {
  window.ReactNativeWebView = { postMessage: vi.fn() };
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(IOS_UA);

  expect(isAndroidNativeApp()).toBe(false);
});

test("Android 일반 브라우저는 Android 앱이 아니다", () => {
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(ANDROID_UA);

  expect(isAndroidNativeApp()).toBe(false);
});

test.each([
  ["iOS 앱", IOS_UA, true, true],
  ["Android 앱", ANDROID_UA, true, false],
  ["iOS 브라우저", IOS_UA, false, false],
])("%s의 iOS 앱 여부를 판별한다", (_, userAgent, inApp, expected) => {
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(userAgent);
  if (inApp) {
    window.ReactNativeWebView = { postMessage: vi.fn() };
  }

  expect(isIosNativeApp()).toBe(expected);
});
