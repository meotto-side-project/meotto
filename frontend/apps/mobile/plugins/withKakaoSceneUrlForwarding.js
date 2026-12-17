const fs = require("node:fs");
const path = require("node:path");

const { withDangerousMod } = require("expo/config-plugins");

const IMPORT_LINE = "import kakao_login";
const MARKER = "// kakao-login: scene url forwarding";
const SCENE_CLASS_OPEN = "class SceneDelegate: ExpoAppSceneDelegate {";

const SCENE_URL_OVERRIDE = `  ${MARKER}
  override func scene(
    _ scene: UIScene,
    openURLContexts URLContexts: Set<UIOpenURLContext>
  ) {
    let remaining = URLContexts.filter { context in
      guard kakao_login.RNKakaoLogins.isKakaoTalkLoginUrl(context.url) else {
        return true
      }
      _ = kakao_login.RNKakaoLogins.handleOpen(context.url)
      return false
    }
    if !remaining.isEmpty {
      super.scene(scene, openURLContexts: remaining)
    }
  }
`;

// 카카오 플러그인은 AppDelegate의 application(_:open:options:)에만 URL 전달 코드를 넣는다.
// Expo 58은 SceneDelegate 방식이라 그 함수가 없어, 카카오톡에서 돌아온 URL이 SDK에 닿지 않는다.
function injectSceneUrlForwarding(contents) {
  if (contents.includes(MARKER)) {
    return contents;
  }
  if (!contents.includes(SCENE_CLASS_OPEN)) {
    throw new Error(
      "SceneDelegate.swift 구조가 예상과 달라 카카오 URL 전달 코드를 넣지 못했다.",
    );
  }

  const withImport = contents.includes(IMPORT_LINE)
    ? contents
    : contents.replace(/^(internal import Expo\n)/m, `$1${IMPORT_LINE}\n`);

  return withImport.replace(
    SCENE_CLASS_OPEN,
    `${SCENE_CLASS_OPEN}\n${SCENE_URL_OVERRIDE}`,
  );
}

module.exports = function withKakaoSceneUrlForwarding(config) {
  return withDangerousMod(config, [
    "ios",
    async (modConfig) => {
      const filePath = path.join(
        modConfig.modRequest.platformProjectRoot,
        modConfig.modRequest.projectName ?? "",
        "SceneDelegate.swift",
      );
      const contents = await fs.promises.readFile(filePath, "utf8");
      await fs.promises.writeFile(filePath, injectSceneUrlForwarding(contents));
      return modConfig;
    },
  ]);
};
