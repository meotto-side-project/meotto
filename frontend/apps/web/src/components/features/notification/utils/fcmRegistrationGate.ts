// 로그아웃과 탈퇴는 등록 훅과 다른 화면에서 시작하므로, 등록을 막는 상태를 모듈 메모리에서 함께 본다.
// 둘이 겹칠 수 있어 진행 중인 개수를 센다. 하나가 실패해도 다른 하나가 남아 있으면 풀지 않는다.
let pendingSessionEnds = 0;
let sessionEnded = false;
const inFlight = new Set<Promise<void>>();
const resumeListeners = new Set<() => void>();

export const isFcmRegistrationPaused = (): boolean =>
  pendingSessionEnds > 0 || sessionEnded;

export const beginSessionEnd = () => {
  pendingSessionEnds += 1;
};

/** 세션이 끝났으면 막은 채로 두고, 모두 실패해 세션이 남았으면 풀어 다시 등록하게 한다. */
export const settleSessionEnd = (ended: boolean) => {
  pendingSessionEnds -= 1;
  if (ended) sessionEnded = true;
  if (!isFcmRegistrationPaused()) {
    resumeListeners.forEach((listener) => listener());
  }
};

/** 끝난 세션의 막음만 푼다. 진행 중인 로그아웃이나 탈퇴가 있으면 계속 막힌다. */
export const clearEndedSession = () => {
  sessionEnded = false;
};

export const subscribeFcmRegistrationResume = (
  listener: () => void,
): (() => void) => {
  resumeListeners.add(listener);
  return () => {
    resumeListeners.delete(listener);
  };
};

/** reject하지 않는 promise만 넘긴다. */
export const trackFcmRegistration = (registration: Promise<void>) => {
  inFlight.add(registration);
  void registration.then(() => inFlight.delete(registration));
};

export const waitForFcmRegistrations = async (): Promise<void> => {
  await Promise.all(inFlight);
};

export const resetFcmRegistrationGate = () => {
  pendingSessionEnds = 0;
  sessionEnded = false;
  inFlight.clear();
  resumeListeners.clear();
};
