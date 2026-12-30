import type { ConfigContext, ExpoConfig } from "expo/config";

const APP_IDENTIFIER = "com.meotto";
const KAKAO_MAVEN_REPO =
  "https://devrepo.kakao.com/nexus/content/groups/public/";

// 키가 없으면 카카오 플러그인을 빼서 빈 URL scheme("kakao")이 네이티브에 들어가지 않게 한다.
// 이때 앱은 빌드되고, 카카오 요청은 JS에서 unavailable로 응답한다.
const kakaoNativeAppKey = process.env.EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY?.trim();

// 네이버도 같다. 두 값이 모두 있어야 플러그인을 켜고, 없으면 네이버 요청은 JS에서 unavailable로 응답한다.
const naverClientId = process.env.EXPO_PUBLIC_NAVER_CLIENT_ID?.trim();
const naverClientSecret = process.env.EXPO_PUBLIC_NAVER_CLIENT_SECRET?.trim();
const APP_URL_SCHEME = "meotto";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "mobile",
  slug: "mobile",
  owner: "baegyeongs-team",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: APP_URL_SCHEME,
  userInterfaceStyle: "automatic",
  ios: {
    icon: "./assets/expo.icon",
    bundleIdentifier: APP_IDENTIFIER,
  },
  android: {
    package: APP_IDENTIFIER,
    adaptiveIcon: {
      backgroundColor: "#E6F4FE",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: "server",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        backgroundColor: "#000000",
        image: "./assets/images/splash-logo.png",
        imageWidth: 135,
      },
    ],
    "expo-secure-store",
    "expo-apple-authentication",
    [
      "expo-image-picker",
      {
        photosPermission: "프로필 사진을 고르기 위해 사진 보관함에 접근합니다.",
        cameraPermission: false,
        microphonePermission: false,
      },
    ],
    // dangerous mod는 나중에 적은 플러그인이 먼저 실행된다. 네이버 scene 플러그인은
    // 카카오가 만든 scene override에 합쳐야 하므로 카카오보다 위에 둔다.
    ...(naverClientId && naverClientSecret
      ? ([
          ["@react-native-seoul/naver-login", { urlScheme: APP_URL_SCHEME }],
          "./plugins/withNaverSceneUrlForwarding",
        ] satisfies NonNullable<ExpoConfig["plugins"]>)
      : []),
    ...(kakaoNativeAppKey
      ? ([
          [
            "@react-native-seoul/kakao-login",
            { kakaoAppKey: kakaoNativeAppKey },
          ],
          "./plugins/withKakaoSceneUrlForwarding",
          [
            "expo-build-properties",
            { android: { extraMavenRepos: [KAKAO_MAVEN_REPO] } },
          ],
        ] satisfies NonNullable<ExpoConfig["plugins"]>)
      : []),
  ],
  extra: {
    eas: { projectId: "eba76263-d445-4201-95fc-f50f2d37d398" },
  },
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
