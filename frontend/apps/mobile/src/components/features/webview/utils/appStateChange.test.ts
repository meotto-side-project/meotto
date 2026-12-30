import { shouldResendOnAppStateChange } from "@/components/features/webview/utils/appStateChange";

describe("shouldResendOnAppStateChange", () => {
  it("background에서 active로 돌아오면 true다", () => {
    expect(shouldResendOnAppStateChange("background", "active")).toBe(true);
  });

  it("iOS 권한 창이 만드는 inactive → active는 false다", () => {
    expect(shouldResendOnAppStateChange("inactive", "active")).toBe(false);
  });

  it.each([
    ["active", "background"],
    ["active", "inactive"],
    ["background", "inactive"],
    ["active", "active"],
    [null, "active"],
    [undefined, "active"],
  ] as const)("%s → %s는 false다", (previous, next) => {
    expect(shouldResendOnAppStateChange(previous, next)).toBe(false);
  });
});
