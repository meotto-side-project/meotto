import {
  type PushTokenResultPayload,
  subscribePushTokenResult,
} from "@/lib/bridge/subscribePushTokenResult";

// 앱은 PUSH_TOKEN_RESULT를 첫 로드 때 한 번만 보낸다. 로그인 화면에서 시작하면
// 등록 컴포넌트가 뜨기 전에 메시지가 오므로, 앱 실행 동안 메모리에만 마지막 결과를 보관한다.
let latest: PushTokenResultPayload | null = null;
const listeners = new Set<() => void>();

export const getPushTokenResult = (): PushTokenResultPayload | null => latest;

export const subscribePushTokenStore = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const setPushTokenResult = (next: PushTokenResultPayload) => {
  latest = next;
  listeners.forEach((listener) => listener());
};

export const listenPushTokenResult = (): (() => void) =>
  subscribePushTokenResult(setPushTokenResult);

export const resetPushTokenStore = () => {
  latest = null;
  listeners.clear();
};
