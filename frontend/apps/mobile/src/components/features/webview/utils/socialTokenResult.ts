import type {
  SocialProvider,
  SocialTokenResultPayload,
} from "@/components/features/webview/schemas/bridge";

const SDK_READY_PROVIDERS: readonly SocialProvider[] = [
  "kakao",
  "naver",
  "apple",
];

// Apple 로그인은 iOS 네이티브만 지원한다. Android 요청은 unavailable로 막는다.
export function isProviderAvailable(
  provider: SocialProvider,
  os: string,
): boolean {
  if (provider === "apple" && os !== "ios") {
    return false;
  }
  return SDK_READY_PROVIDERS.includes(provider);
}

// 네이티브 SDK가 취소를 별도 코드 없이 메시지로만 알려 주므로 메시지로 판별한다.
// Android에서 카카오톡 없이 브라우저 동의 화면을 취소하면 "User denied access"(access_denied)로 온다.
const CANCELLED_MESSAGE = /cancel|access_denied|user denied access/i;

// expo-apple-authentication은 사용자가 취소하면 이 code로 reject한다.
const CANCELLED_CODE = "ERR_REQUEST_CANCELED";

export function isCancelledError(error: unknown): boolean {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === CANCELLED_CODE
  ) {
    return true;
  }
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error !== null && "message" in error
        ? String(error.message)
        : "";
  return CANCELLED_MESSAGE.test(message);
}

export function toTokenResult(
  provider: SocialProvider,
  accessToken: string | undefined,
): SocialTokenResultPayload {
  return accessToken
    ? { provider, status: "success", token: accessToken }
    : { provider, status: "error" };
}

export function toErrorResult(
  provider: SocialProvider,
  error: unknown,
): SocialTokenResultPayload {
  return { provider, status: isCancelledError(error) ? "cancelled" : "error" };
}

// 네이버 SDK는 reject 대신 isSuccess와 failureResponse.isCancel로 결과를 알려 준다.
export interface NaverLoginResult {
  isSuccess: boolean;
  successResponse?: { accessToken: string };
  failureResponse?: { message: string; isCancel: boolean };
}

export function toNaverResult(
  result: NaverLoginResult,
): SocialTokenResultPayload {
  if (result.isSuccess) {
    return toTokenResult("naver", result.successResponse?.accessToken);
  }
  return {
    provider: "naver",
    status: result.failureResponse?.isCancel ? "cancelled" : "error",
  };
}
