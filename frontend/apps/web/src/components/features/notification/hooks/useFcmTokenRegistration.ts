import { useEffect } from "react";

import { isInNativeApp } from "@/lib/bridge/nativeEnvironment";
import { type PushTokenResultPayload } from "@/lib/bridge/subscribePushTokenResult";

import { useRegisterFcmTokenMutation } from "../queries/useRegisterFcmTokenMutation";
import {
  clearEndedSession,
  isFcmRegistrationPaused,
  subscribeFcmRegistrationResume,
  trackFcmRegistration,
} from "../utils/fcmRegistrationGate";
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
    let inFlightToken: string | null = null;
    let queuedToken: string | null | undefined;
    let initialSent = false;
    let waitTimer: ReturnType<typeof setTimeout> | undefined;

    // 로그아웃이나 탈퇴 뒤에는 막힌 채로 남는다. 다시 로그인해 보호 화면이 새로 뜨면 여기서 푼다.
    // cacheComponents에서는 로그아웃 중에 다른 화면을 다녀와도 여기가 다시 실행되므로 진행 중인 것은 풀지 않는다.
    clearEndedSession();

    // 실패는 화면에 알리지 않고 다음 visible 때 다시 부른다. 세션 종료는 전역 MutationCache가 처리한다.
    const register = (fcmToken: string | null) => {
      if (inFlight || isFcmRegistrationPaused()) return;
      inFlight = true;
      inFlightToken = fcmToken;
      const registration = mutateAsync({ fcmToken })
        .catch(() => undefined)
        .then(() => {
          inFlight = false;
          const next = queuedToken;
          queuedToken = undefined;
          if (disposed || next === undefined) return;
          register(next);
        });
      trackFcmRegistration(registration);
    };

    // 앱은 포그라운드로 돌아올 때도 결과를 다시 보낸다. Android 웹뷰는 visibilitychange가 확실하지 않아
    // 토큰이 없는 결과에도 C-1을 부른다. 진행 중이면 아직 안 보낸 최신 토큰만 남겨 뒀다가 끝난 뒤 보낸다.
    const registerFromMessage = (fcmToken: string | null) => {
      if (!inFlight) {
        register(fcmToken);
      } else if (fcmToken !== null) {
        queuedToken = fcmToken === inFlightToken ? undefined : fcmToken;
      }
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
      } else {
        registerFromMessage(toFcmToken(result));
      }
    });

    // 앞선 C-1이 제한 시간을 넘겨 아직 진행 중이면 끝난 뒤에 보낸다.
    const unsubscribeResume = subscribeFcmRegistrationResume(() => {
      if (!initialSent) return;
      const fcmToken = toFcmToken(getPushTokenResult());
      if (inFlight) {
        queuedToken = fcmToken;
      } else {
        register(fcmToken);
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
      unsubscribeResume();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [mutateAsync]);
};
