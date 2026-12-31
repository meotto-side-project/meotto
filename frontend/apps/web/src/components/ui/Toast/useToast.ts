import { useCallback, useEffect, useRef, useState } from "react";

import { type ToastVariant } from "./Toast";

const DEFAULT_DURATION_MS = 3000;

export const useToast = (durationMs = DEFAULT_DURATION_MS) => {
  const [message, setMessage] = useState<string | null>(null);
  const [variant, setVariant] = useState<ToastVariant>("error");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const showToast = useCallback(
    (next: string, nextVariant: ToastVariant = "error") => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
      setMessage(next);
      setVariant(nextVariant);
      timerRef.current = setTimeout(() => {
        setMessage(null);
        timerRef.current = null;
      }, durationMs);
    },
    [durationMs],
  );

  useEffect(() => clearTimer, []);

  return { message, variant, showToast };
};
