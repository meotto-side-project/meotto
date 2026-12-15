import { postToNative } from "@/lib/bridge/postToNative";
import {
  type SocialTokenResultPayload,
  subscribeSocialTokenResult,
} from "@/lib/bridge/subscribeSocialTokenResult";

import type { SocialLoginProvider } from "../queries/useSocialLoginMutation";

// 결정 사항에 따라 응답 시간 제한은 두지 않는다. 화면을 떠나면 signal로 구독을 정리한다.
export const requestSocialToken = (
  provider: SocialLoginProvider,
  signal: AbortSignal,
): Promise<SocialTokenResultPayload> =>
  new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }

    const unsubscribe = subscribeSocialTokenResult(provider, (payload) => {
      signal.removeEventListener("abort", handleAbort);
      unsubscribe();
      resolve(payload);
    });

    function handleAbort() {
      unsubscribe();
      reject(signal.reason);
    }

    signal.addEventListener("abort", handleAbort, { once: true });
    postToNative({ type: "REQUEST_SOCIAL_TOKEN", payload: { provider } });
  });
