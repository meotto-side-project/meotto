const fs = require("node:fs");
const path = require("node:path");

const { withDangerousMod } = require("expo/config-plugins");

const IMPORT_LINE = "import NaverThirdPartyLogin";
const MARKER = "// naver-login: scene url forwarding";
const SCENE_CLASS_OPEN = "class SceneDelegate: ExpoAppSceneDelegate {";
const KAKAO_MARKER = "// kakao-login: scene url forwarding";
const SCENE_OVERRIDE_SIGNATURE = `  override func scene(
    _ scene: UIScene,
    openURLContexts URLContexts: Set<UIOpenURLContext>
  ) {
`;

// 네이버 SDK 로그인 결과 URL의 host (SDK의 kCheckResultPage).
// 앱 scheme(meotto)이 딥링크와 같아서 host로 구분해야 expo-router 링크를 가로채지 않는다.
const NAVER_FORWARD = `    ${MARKER}
    let naverContexts = URLContexts.filter {
      $0.url.host == "thirdPartyLoginResult"
    }
    if !naverContexts.isEmpty {
      NaverThirdPartyLoginConnection.getSharedInstance().scene(
        scene,
        openURLContexts: naverContexts
      )
    }
    let URLContexts = URLContexts.subtracting(naverContexts)
`;

const STANDALONE_OVERRIDE = `${SCENE_OVERRIDE_SIGNATURE}${NAVER_FORWARD}    if !URLContexts.isEmpty {
      super.scene(scene, openURLContexts: URLContexts)
    }
  }
`;

// 네이버 플러그인은 AppDelegate의 application(_:open:options:)에만 URL 전달 코드를 넣는다.
// Expo 58은 SceneDelegate 방식이라 그 함수가 없어, 네이버 앱·브라우저에서 돌아온 URL이 SDK에 닿지 않는다.
// 카카오 플러그인이 같은 scene(_:openURLContexts:)을 이미 override했으면 중복 정의가 되므로 그 본문 앞에 합친다.
function injectSceneUrlForwarding(contents) {
  if (contents.includes(MARKER)) {
    return contents;
  }
  if (!contents.includes(SCENE_CLASS_OPEN)) {
    throw new Error(
      "SceneDelegate.swift 구조가 예상과 달라 네이버 URL 전달 코드를 넣지 못했다.",
    );
  }

  const withImport = contents.includes(IMPORT_LINE)
    ? contents
    : contents.replace(/^(internal import Expo\n)/m, `$1${IMPORT_LINE}\n`);

  if (withImport.includes(KAKAO_MARKER)) {
    const kakaoOverride = `  ${KAKAO_MARKER}\n${SCENE_OVERRIDE_SIGNATURE}`;
    if (!withImport.includes(kakaoOverride)) {
      throw new Error(
        "카카오 scene override 구조가 예상과 달라 네이버 URL 전달 코드를 합치지 못했다.",
      );
    }
    return withImport.replace(
      kakaoOverride,
      `${kakaoOverride}${NAVER_FORWARD}`,
    );
  }

  return withImport.replace(
    SCENE_CLASS_OPEN,
    `${SCENE_CLASS_OPEN}\n${STANDALONE_OVERRIDE}`,
  );
}

function withNaverSceneUrlForwarding(config) {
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
}

module.exports = withNaverSceneUrlForwarding;
module.exports.injectSceneUrlForwarding = injectSceneUrlForwarding;
