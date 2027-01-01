import Constants from "expo-constants";

function parseOrigin(value: string | undefined): string | null {
  if (!value) {
    return null;
  }

  try {
    const { origin, protocol } = new URL(value);
    if (protocol !== "http:" && protocol !== "https:") {
      return null;
    }
    return origin;
  } catch {
    return null;
  }
}

// Expo는 EXPO_PUBLIC_* 를 정적 멤버 접근으로 쓸 때만 값을 인라인한다.
export const webOrigin = parseOrigin(process.env.EXPO_PUBLIC_WEB_URL);

export const kakaoNativeAppKey =
  process.env.EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY?.trim() || null;

export const naverClientId =
  process.env.EXPO_PUBLIC_NAVER_CLIENT_ID?.trim() || null;

export const naverClientSecret =
  process.env.EXPO_PUBLIC_NAVER_CLIENT_SECRET?.trim() || null;

export const naverAppName =
  process.env.EXPO_PUBLIC_NAVER_APP_NAME?.trim() || "MEOTTO";

// app.config.ts가 Firebase 설정 파일이 모두 있을 때만 true로 넣는다. false면 RNFB 네이티브가 링크되지 않는다.
export function isFirebaseEnabled(): boolean {
  return Constants.expoConfig?.extra?.firebaseEnabled === true;
}
