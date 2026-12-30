const fs = require("node:fs");
const path = require("node:path");

// app.config.ts와 react-native.config.js가 함께 쓴다. 자동 링크는 gradle·pod가 다른 작업 폴더에서
// 부를 수 있어 상대 경로는 앱 폴더 기준으로 푼다.
const APP_ROOT = path.resolve(__dirname, "..");

const DEFAULT_ANDROID_FILE = "./google-services.json";
const DEFAULT_IOS_FILE = "./GoogleService-Info.plist";

function isFile(filePath) {
  try {
    return fs.statSync(path.resolve(APP_ROOT, filePath)).isFile();
  } catch {
    return false;
  }
}

/**
 * EAS의 file 환경 변수는 받은 파일의 절대 경로를 넣어 준다. 두 파일이 모두 있을 때만 Firebase를 켠다.
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {{ enabled: boolean; androidFile: string; iosFile: string }}
 */
function resolveFirebaseFiles(env = process.env) {
  const androidFile = env.GOOGLE_SERVICES_JSON?.trim() || DEFAULT_ANDROID_FILE;
  const iosFile = env.GOOGLE_SERVICE_INFO_PLIST?.trim() || DEFAULT_IOS_FILE;
  return {
    enabled: isFile(androidFile) && isFile(iosFile),
    androidFile,
    iosFile,
  };
}

module.exports = { resolveFirebaseFiles };
