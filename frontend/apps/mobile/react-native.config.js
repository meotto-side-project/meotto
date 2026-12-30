const { resolveFirebaseFiles } = require("./plugins/firebaseFiles");

// Firebase 설정 파일 없이 빌드하면 RNFB 네이티브가 초기화되지 않은 채 링크되므로 자동 링크에서 뺀다.
const NOT_LINKED = { platforms: { android: null, ios: null } };

module.exports = resolveFirebaseFiles().enabled
  ? {}
  : {
      dependencies: {
        "@react-native-firebase/app": NOT_LINKED,
        "@react-native-firebase/messaging": NOT_LINKED,
      },
    };
