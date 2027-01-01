import { act, renderHook } from "@testing-library/react-native";

import type { NotificationPath } from "@/components/features/webview/constants/paths";
import { useInitialNotificationPath } from "@/components/features/webview/hooks/useInitialNotificationPath";

let mockResolveRead: (path: NotificationPath | null) => void = () => {};

jest.mock(
  "@/components/features/webview/utils/readInitialNotificationPath",
  () => ({
    readInitialNotificationPath: () =>
      new Promise((resolve) => {
        mockResolveRead = resolve;
      }),
  }),
);

describe("useInitialNotificationPath", () => {
  it("읽기가 끝나면 ready와 경로를 돌려준다", async () => {
    const { result } = await renderHook(() => useInitialNotificationPath());
    expect(result.current).toEqual({ ready: false });

    await act(async () => {
      mockResolveRead("/new-letters?stampId=1");
    });

    expect(result.current).toEqual({
      ready: true,
      path: "/new-letters?stampId=1",
    });
  });

  it("언마운트 뒤에 읽기가 끝나면 상태를 바꾸지 않는다", async () => {
    const renders: unknown[] = [];
    const { unmount } = await renderHook(() => {
      const state = useInitialNotificationPath();
      renders.push(state);
      return state;
    });
    await unmount();
    const renderCount = renders.length;

    await act(async () => {
      mockResolveRead("/");
    });

    expect(renders).toHaveLength(renderCount);
    expect(renders.at(-1)).toEqual({ ready: false });
  });
});
