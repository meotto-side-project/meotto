const { injectSceneUrlForwarding } = require("./withNaverSceneUrlForwarding");

const BASE = `internal import Expo
import UIKit

class SceneDelegate: ExpoAppSceneDelegate {
}
`;

const KAKAO_OVERRIDE = `  // kakao-login: scene url forwarding
  override func scene(
    _ scene: UIScene,
    openURLContexts URLContexts: Set<UIOpenURLContext>
  ) {
    let remaining = URLContexts
    if !remaining.isEmpty {
      super.scene(scene, openURLContexts: remaining)
    }
  }
`;

const WITH_KAKAO = BASE.replace(
  "class SceneDelegate: ExpoAppSceneDelegate {\n",
  `class SceneDelegate: ExpoAppSceneDelegate {\n${KAKAO_OVERRIDE}`,
);

function count(text, needle) {
  return text.split(needle).length - 1;
}

describe("injectSceneUrlForwarding", () => {
  it("카카오 override가 없으면 단독 override를 넣는다", () => {
    const result = injectSceneUrlForwarding(BASE);

    expect(result).toContain("import NaverThirdPartyLogin");
    expect(count(result, "override func scene(")).toBe(1);
    expect(result).toContain("// naver-login: scene url forwarding");
    expect(result).toContain(
      "super.scene(scene, openURLContexts: URLContexts)",
    );
  });

  it("카카오 override가 있으면 그 본문 앞에 합쳐 override를 중복하지 않는다", () => {
    const result = injectSceneUrlForwarding(WITH_KAKAO);

    expect(count(result, "override func scene(")).toBe(1);
    expect(
      result.indexOf("// naver-login: scene url forwarding"),
    ).toBeGreaterThan(result.indexOf("// kakao-login: scene url forwarding"));
    expect(result.indexOf("// naver-login: scene url forwarding")).toBeLessThan(
      result.indexOf("let remaining"),
    );
  });

  it("이미 적용돼 있으면 그대로 둔다", () => {
    const once = injectSceneUrlForwarding(WITH_KAKAO);

    expect(injectSceneUrlForwarding(once)).toBe(once);
  });

  it("SceneDelegate 구조가 다르면 throw한다", () => {
    expect(() => injectSceneUrlForwarding("class Other {}")).toThrow();
  });

  it("카카오 마커는 있는데 override 모양이 다르면 throw한다", () => {
    const broken = BASE.replace(
      "class SceneDelegate: ExpoAppSceneDelegate {\n",
      "class SceneDelegate: ExpoAppSceneDelegate {\n  // kakao-login: scene url forwarding\n  func other() {}\n",
    );

    expect(() => injectSceneUrlForwarding(broken)).toThrow();
  });
});
