import { login } from "@react-native-seoul/kakao-login";

import type {
  SocialProvider,
  SocialTokenResultPayload,
} from "@/components/features/webview/schemas/bridge";
import {
  isProviderAvailable,
  toErrorResult,
  toTokenResult,
} from "@/components/features/webview/utils/socialTokenResult";
import { kakaoNativeAppKey } from "@/lib/config/env";

export async function requestSocialToken(
  provider: SocialProvider,
): Promise<SocialTokenResultPayload> {
  if (!isProviderAvailable(provider)) {
    return { provider, status: "unavailable" };
  }

  switch (provider) {
    case "kakao":
      return requestKakaoToken();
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
