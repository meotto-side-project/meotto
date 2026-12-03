import { useSyncExternalStore } from "react";
import { z } from "zod";

import { listenNativeMessages, parseBridgeData } from "./nativeMessage";

const authStateMessageSchema = z.object({
  type: z.literal("AUTH_STATE"),
  payload: z.object({ loggedIn: z.boolean() }),
});

export type AuthState = "outside-app" | "pending" | "loggedIn" | "loggedOut";

type ReceivedAuthState = Extract<AuthState, "loggedIn" | "loggedOut">;

const toAuthState = (data: unknown): ReceivedAuthState | null => {
  const result = authStateMessageSchema.safeParse(parseBridgeData(data));
  if (!result.success) {
    return null;
  }
  return result.data.payload.loggedIn ? "loggedIn" : "loggedOut";
};

const isInApp = () => window.ReactNativeWebView !== undefined;

const readBootstrapped = () => toAuthState(window.__MEOTTO_AUTH_STATE__);

let received: ReceivedAuthState | null = null;
let stopListening: (() => void) | null = null;
const subscribers = new Set<() => void>();

const notify = () => subscribers.forEach((callback) => callback());

const subscribe = (callback: () => void): (() => void) => {
  if (!isInApp()) {
    return () => {};
  }
  subscribers.add(callback);
  if (!stopListening) {
    received = readBootstrapped() ?? received;
    stopListening = listenNativeMessages((data) => {
      const next = toAuthState(data);
      if (next && next !== received) {
        received = next;
        notify();
      }
    });
  }
  return () => {
    subscribers.delete(callback);
    if (subscribers.size === 0) {
      stopListening?.();
      stopListening = null;
    }
  };
};

const getSnapshot = (): AuthState => {
  if (!isInApp()) {
    return "outside-app";
  }
  if (stopListening) {
    return received ?? "pending";
  }
  return readBootstrapped() ?? received ?? "pending";
};

// 서버는 앱 안인지 알 수 없다. hydration 때는 이 값으로 맞춘 뒤 클라이언트 값으로 다시 렌더링된다.
const getServerSnapshot = (): AuthState => "pending";

export const useAuthState = (): AuthState =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
