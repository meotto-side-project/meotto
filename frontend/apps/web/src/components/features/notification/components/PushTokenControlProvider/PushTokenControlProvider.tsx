"use client";

import { type ReactNode, useMemo } from "react";

import {
  type PushTokenControl,
  PushTokenControlContext,
} from "@/lib/notification/pushTokenControlContext";

import { useUnregisterFcmTokenMutation } from "../../queries/useUnregisterFcmTokenMutation";
import {
  pauseFcmRegistration,
  resumeFcmRegistration,
  waitForFcmRegistrations,
} from "../../utils/fcmRegistrationGate";
import { runWithTimeLimit } from "../../utils/runWithTimeLimit";

export const PUSH_TOKEN_CONTROL_TIMEOUT_MS = 3000;

interface PushTokenControlProviderProps {
  children: ReactNode;
}

const PushTokenControlProvider = ({
  children,
}: PushTokenControlProviderProps) => {
  const { mutateAsync: unregister } = useUnregisterFcmTokenMutation();

  const control = useMemo<PushTokenControl>(
    () => ({
      pause: () => {
        pauseFcmRegistration();
        return runWithTimeLimit(
          waitForFcmRegistrations,
          PUSH_TOKEN_CONTROL_TIMEOUT_MS,
        );
      },
      // 제한 시간이 지난 C-2는 반드시 취소한다. 늦게 401을 받아 재발급을 타면 그사이 새로 로그인한
      // 사용자의 세션으로 재시도되어 남의 토큰을 지울 수 있다. 오프라인이라 멈춰 있던 C-2도
      // 나중에 재개될 때 취소된 signal이라 나가지 않는다.
      release: () => {
        pauseFcmRegistration();
        return runWithTimeLimit(async (signal) => {
          await waitForFcmRegistrations();
          if (signal.aborted) return;
          await unregister(signal);
        }, PUSH_TOKEN_CONTROL_TIMEOUT_MS);
      },
      resume: resumeFcmRegistration,
    }),
    [unregister],
  );

  return (
    <PushTokenControlContext value={control}>
      {children}
    </PushTokenControlContext>
  );
};

export default PushTokenControlProvider;
