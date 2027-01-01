// 로그아웃과 탈퇴는 등록 훅과 다른 화면에서 시작하므로, 등록을 막는 상태를 모듈 메모리에서 함께 본다.
let paused = false;
const inFlight = new Set<Promise<void>>();
const resumeListeners = new Set<() => void>();

export const isFcmRegistrationPaused = (): boolean => paused;

export const pauseFcmRegistration = () => {
  paused = true;
};

export const resumeFcmRegistration = () => {
  if (!paused) return;
  paused = false;
  resumeListeners.forEach((listener) => listener());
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
  paused = false;
  inFlight.clear();
  resumeListeners.clear();
};
