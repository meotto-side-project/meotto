import { render, renderHook, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";

import { useIsAppleLoginAvailable } from "./useIsAppleLoginAvailable";

const ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 Mobile Safari/537.36";
const IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148";

afterEach(() => {
  delete window.ReactNativeWebView;
  vi.restoreAllMocks();
});

test.each([
  ["iOS 앱", IOS_UA, true, true],
  ["Android 앱", ANDROID_UA, true, false],
  ["Android 브라우저", ANDROID_UA, false, false],
  ["iOS 브라우저", IOS_UA, false, false],
])(
  "%s에서 Apple 버튼 노출 여부를 판별한다",
  (_, userAgent, inApp, expected) => {
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(userAgent);
    if (inApp) {
      window.ReactNativeWebView = { postMessage: vi.fn() };
    }

    const { result } = renderHook(() => useIsAppleLoginAvailable());

    expect(result.current).toBe(expected);
  },
);

test("iOS 앱도 SSR과 첫 하이드레이션은 false, 이후 true를 반환한다", () => {
  window.ReactNativeWebView = { postMessage: vi.fn() };
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(IOS_UA);
  const snapshots: boolean[] = [];
  const Probe = () => {
    const available = useIsAppleLoginAvailable();
    snapshots.push(available);
    return <output>{String(available)}</output>;
  };
  const container = document.createElement("div");
  container.innerHTML = renderToString(<Probe />);
  expect(snapshots).toEqual([false]);
  snapshots.length = 0;
  document.body.appendChild(container);

  render(<Probe />, { container, hydrate: true });

  expect(snapshots[0]).toBe(false);
  expect(snapshots.at(-1)).toBe(true);
  expect(screen.getByRole("status")).toHaveTextContent("true");
});
