import { createContext, useContext } from "react";

export const SessionEndContext = createContext<(() => void) | null>(null);

export function useEndSession(): () => void {
  const endSession = useContext(SessionEndContext);
  if (!endSession) {
    throw new Error("SessionEndContext 안에서만 쓸 수 있습니다.");
  }
  return endSession;
}
