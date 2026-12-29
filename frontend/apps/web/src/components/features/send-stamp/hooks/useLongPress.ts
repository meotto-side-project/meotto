import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

const HOLD_KEYS = ["Enter", " "] as const;

type HoldKey = (typeof HOLD_KEYS)[number];

export type LongPressSource = "pointer" | HoldKey;

interface UseLongPressOptions {
  durationMs: number;
  disabled?: boolean;
  onComplete: (source: LongPressSource) => void;
  // 시각 표현이 판정 타이머와 같은 순간에 시작하고 멈추도록 알려준다.
  onStart?: () => void;
  onCancel?: () => void;
}

const isHoldKey = (key: string): key is HoldKey =>
  (HOLD_KEYS as readonly string[]).includes(key);

// 판정만 담당한다. 시각 표현(게이지 등)은 isPressing만 보고 따로 그린다.
export const useLongPress = ({
  durationMs,
  disabled = false,
  onComplete,
  onStart,
  onCancel,
}: UseLongPressOptions) => {
  const [isPressing, setIsPressing] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCompleteRef = useRef(onComplete);
  const onStartRef = useRef(onStart);
  const onCancelRef = useRef(onCancel);
  const disabledRef = useRef(disabled);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    onStartRef.current = onStart;
    onCancelRef.current = onCancel;
    disabledRef.current = disabled;
  });

  const cancel = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
      onCancelRef.current?.();
    }
    setIsPressing(false);
  }, []);

  const start = useCallback(
    (source: LongPressSource) => {
      if (timerRef.current !== null) return;
      setIsPressing(true);
      onStartRef.current?.();
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        setIsPressing(false);
        if (!disabledRef.current) onCompleteRef.current(source);
      }, durationMs);
    },
    [durationMs],
  );

  useEffect(() => cancel, [cancel]);

  const handlers = {
    onPointerDown: (event: PointerEvent) => {
      if (disabled || event.button !== 0) return;
      // 터치는 누른 요소가 포인터를 붙잡아 밖으로 나가도 pointerleave가 오지 않으므로 놓아 준다.
      const target = event.currentTarget;
      if (
        "hasPointerCapture" in target &&
        target.hasPointerCapture(event.pointerId)
      ) {
        target.releasePointerCapture(event.pointerId);
      }
      start("pointer");
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onKeyDown: (event: KeyboardEvent) => {
      if (!isHoldKey(event.key)) return;
      // 기본 동작(클릭)을 막고 길게 누름으로만 동작시킨다.
      event.preventDefault();
      if (disabled || event.repeat) return;
      start(event.key);
    },
    onKeyUp: (event: KeyboardEvent) => {
      if (isHoldKey(event.key)) cancel();
    },
    onBlur: cancel,
    // 모바일 웹뷰의 길게 누르기 컨텍스트 메뉴를 막는다.
    onContextMenu: (event: { preventDefault: () => void }) =>
      event.preventDefault(),
  };

  return { isPressing: isPressing && !disabled, handlers };
};
