import { login } from "@react-native-seoul/kakao-login";
import NaverLogin from "@react-native-seoul/naver-login";
import * as AppleAuthentication from "expo-apple-authentication";
import Constants from "expo-constants";
import { Platform } from "react-native";

import type {
  SocialProvider,
  SocialTokenResultPayload,
} from "@/components/features/webview/schemas/bridge";
import {
  isProviderAvailable,
  toErrorResult,
  toNaverResult,
  toTokenResult,
} from "@/components/features/webview/utils/socialTokenResult";
import {
  kakaoNativeAppKey,
  naverAppName,
  naverClientId,
  naverClientSecret,
} from "@/lib/config/env";

const rawScheme = Constants.expoConfig?.scheme;
const appUrlScheme = Array.isArray(rawScheme) ? rawScheme[0] : rawScheme;

export async function requestSocialToken(
  provider: SocialProvider,
): Promise<SocialTokenResultPayload> {
  if (!isProviderAvailable(provider, Platform.OS)) {
    return { provider, status: "unavailable" };
  }

  switch (provider) {
    case "kakao":
      return requestKakaoToken();
    case "naver":
      return requestNaverToken();
    case "apple":
      return requestAppleToken();
    default:
      return { provider, status: "unavailable" };
  }
}

async function requestKakaoToken(): Promise<SocialTokenResultPayload> {
  // 키 없이 빌드하면 카카오 플러그인이 빠져 네이티브가 초기화되지 않는다.
  if (!kakaoNativeAppKey) {
    return { provider: "kakao", status: "unavailable" };
  }

  try {
    const token = await login();
    return toTokenResult("kakao", token.accessToken);
  } catch (error) {
    return toErrorResult("kakao", error);
  }
}

async function requestAppleToken(): Promise<SocialTokenResultPayload> {
  try {
    // 시뮬레이터 등 Apple 로그인을 쓸 수 없는 기기는 시스템 창을 띄우지 않고 unavailable로 답한다.
    if (!(await AppleAuthentication.isAvailableAsync())) {
      return { provider: "apple", status: "unavailable" };
    }
    const credential = await AppleAuthentication.signInAsync();
    return toTokenResult("apple", credential.identityToken ?? undefined);
  } catch (error) {
    return toErrorResult("apple", error);
  }
}

let naverInitialized = false;

async function requestNaverToken(): Promise<SocialTokenResultPayload> {
  // 키 없이 빌드하면 네이버 플러그인이 빠져 iOS URL scheme 처리가 없다.
  if (!naverClientId || !naverClientSecret || !appUrlScheme) {
    return { provider: "naver", status: "unavailable" };
  }

  try {
    if (!naverInitialized) {
      NaverLogin.initialize({
        appName: naverAppName,
        consumerKey: naverClientId,
        consumerSecret: naverClientSecret,
        serviceUrlSchemeIOS: appUrlScheme,
      });
      naverInitialized = true;
    }
    return toNaverResult(await NaverLogin.login());
  } catch (error) {
    return toErrorResult("naver", error);
  }
}
