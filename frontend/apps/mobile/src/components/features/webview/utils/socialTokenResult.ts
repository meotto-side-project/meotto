import type {
  SocialProvider,
  SocialTokenResultPayload,
} from "@/components/features/webview/schemas/bridge";

// SDK가 있는 provider만 둔다. Apple은 SDK가 들어올 때 여기에 추가한다.
const SDK_READY_PROVIDERS: readonly SocialProvider[] = ["kakao", "naver"];

export function isProviderAvailable(provider: SocialProvider): boolean {
  return SDK_READY_PROVIDERS.includes(provider);
}

// 네이티브 SDK가 취소를 별도 코드 없이 메시지로만 알려 주므로 메시지로 판별한다.
// Android에서 카카오톡 없이 브라우저 동의 화면을 취소하면 "User denied access"(access_denied)로 온다.
const CANCELLED_MESSAGE = /cancel|access_denied|user denied access/i;

export function isCancelledError(error: unknown): boolean {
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
