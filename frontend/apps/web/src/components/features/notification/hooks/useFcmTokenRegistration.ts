import { useEffect } from "react";

import { isInNativeApp } from "@/lib/bridge/nativeEnvironment";
import { type PushTokenResultPayload } from "@/lib/bridge/subscribePushTokenResult";

import { useRegisterFcmTokenMutation } from "../queries/useRegisterFcmTokenMutation";
import {
  getPushTokenResult,
  subscribePushTokenStore,
} from "../utils/pushTokenStore";

export const PUSH_TOKEN_WAIT_MS = 3000;

const toFcmToken = (result: PushTokenResultPayload | null): string | null =>
  result?.status === "granted" ? result.token : null;

// C-1은 토큰 등록과 함께 lastActiveAt(F-62 판정 기준)을 갱신하므로 토큰이 없어도 null로 부른다.
export const useFcmTokenRegistration = () => {
  const { mutateAsync } = useRegisterFcmTokenMutation();

  useEffect(() => {
    let disposed = false;
    let inFlight = false;
    let queuedToken: string | undefined;
    let initialSent = false;
    let waitTimer: ReturnType<typeof setTimeout> | undefined;

    // 실패는 화면에 알리지 않고 다음 visible 때 다시 부른다. 세션 종료는 전역 MutationCache가 처리한다.
    const register = (fcmToken: string | null) => {
      if (inFlight) return;
      inFlight = true;
      mutateAsync({ fcmToken })
        .catch(() => undefined)
        .finally(() => {
          inFlight = false;
          if (disposed || queuedToken === undefined) return;
          const next = queuedToken;
          queuedToken = undefined;
          register(next);
        });
    };

    // 늦게 온 토큰은 진행 중인 요청 때문에 건너뛰면 다시 받을 기회가 없어 끝난 뒤 보낸다.
    const registerLateToken = (token: string) => {
      if (inFlight) {
        queuedToken = token;
        return;
      }
      register(token);
    };

    const sendInitial = (result: PushTokenResultPayload | null) => {
      initialSent = true;
      clearTimeout(waitTimer);
      register(toFcmToken(result));
    };

    const unsubscribeStore = subscribePushTokenStore(() => {
      const result = getPushTokenResult();
      if (!result) return;
      if (!initialSent) {
        sendInitial(result);
      } else if (result.status === "granted") {
        registerLateToken(result.token);
      }
    });

    const handleVisibilityChange = () => {
      if (!initialSent || document.visibilityState !== "visible") return;
      register(toFcmToken(getPushTokenResult()));
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const memo = getPushTokenResult();
    if (!isInNativeApp() || memo) {
      sendInitial(memo);
    } else {
      waitTimer = setTimeout(() => sendInitial(null), PUSH_TOKEN_WAIT_MS);
    }

    return () => {
      disposed = true;
      clearTimeout(waitTimer);
      unsubscribeStore();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [mutateAsync]);
};
