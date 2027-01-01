import { buildNavigationScript } from "@/components/features/webview/utils/notificationNavigation";

const ORIGIN = "https://meotto.io.kr";

describe("buildNavigationScript", () => {
  it("같은 origin의 경로로 이동하는 스크립트를 만든다", () => {
    expect(buildNavigationScript(ORIGIN, "/new-letters?stampId=3")).toBe(
      'window.location.assign("https://meotto.io.kr/new-letters?stampId=3");true;',
    );
  });

  it("/로 시작하지 않는 경로는 만들지 않는다", () => {
    expect(buildNavigationScript(ORIGIN, ".evil.com/")).toBeNull();
    expect(buildNavigationScript(ORIGIN, "@evil.com/")).toBeNull();
  });
});
