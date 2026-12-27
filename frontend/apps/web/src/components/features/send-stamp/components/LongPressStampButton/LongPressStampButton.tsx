"use client";

import {
  animate,
  type AnimationPlaybackControls,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import * as m from "motion/react-m";
import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
} from "react";

import Button from "@/components/ui/Button/Button";

import { RELEASE_CLICK_WINDOW_MS } from "../../constants/compose";
import {
  GAUGE_FADE_MS,
  GAUGE_RELEASE_MS,
  TREMBLE_MAX_SHIFT_PX,
  TREMBLE_MIN_SCALE,
  TREMBLE_RELEASE_MS,
} from "../../constants/effects";
import { type LongPressSource, useLongPress } from "../../hooks/useLongPress";

// 세기에 비례해 매 프레임 무작위로 흔든다.
const tremble = (value: number) =>
  (Math.random() - 0.5) * 2 * TREMBLE_MAX_SHIFT_PX * value;

interface LongPressStampButtonProps {
  label: string;
  hint: string;
  durationMs: number;
  disabled: boolean;
  onComplete: () => void;
  stamped: boolean;
  stampedLabel: string;
  stampedNotice: string;
  sendDisabled: boolean;
  onSend: () => void;
}

// 판정은 useLongPress, 이 컴포넌트는 motion value로 게이지와 눌림을 그린다.
// 찍힌 뒤에도 같은 버튼 요소를 유지해 게이지와 라벨이 끊김 없이 전환되게 한다.
const LongPressStampButton = ({
  label,
  hint,
  durationMs,
  disabled,
  onComplete,
  stamped,
  stampedLabel,
  stampedNotice,
  sendDisabled,
  onSend,
}: LongPressStampButtonProps) => {
  const hintId = useId();
  const reduced = useReducedMotion();
  // 도장을 찍은 제스처가 아직 해제되지 않았으면 그 입력. 해제가 만드는 클릭을 전송으로 받지 않기 위해 기억한다.
  const stampGestureRef = useRef<LongPressSource | null>(null);
  const ignoreClickRef = useRef(false);
  const ignoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controlsRef = useRef<AnimationPlaybackControls | null>(null);
  // progress는 게이지 폭, tension은 눌림과 떨림의 세기(완료하면 progress는 100%로 두고 tension만 푼다).
  const progress = useMotionValue(0);
  const tension = useMotionValue(0);
  const shiftX = useTransform(tension, tremble);
  const shiftY = useTransform(tension, tremble);
  const scale = useTransform(tension, [0, 1], [1, TREMBLE_MIN_SCALE]);

  const { isPressing, handlers } = useLongPress({
    durationMs,
    disabled: disabled || stamped,
    onComplete: (source) => {
      // 판정 타이머와 애니메이션의 오차를 없애 게이지가 가득 찬 채로 도장이 시작되게 한다.
      controlsRef.current?.stop();
      progress.set(1);
      void animate(tension, 0, {
        duration: TREMBLE_RELEASE_MS / 1000,
        ease: "easeOut",
      });
      stampGestureRef.current = source;
      onComplete();
    },
    onStart: () => {
      controlsRef.current?.stop();
      tension.set(0);
      controlsRef.current = animate(progress, 1, {
        duration: durationMs / 1000,
        ease: "linear",
      });
      void animate(tension, 1, {
        duration: durationMs / 1000,
        ease: "linear",
      });
    },
    onCancel: () => {
      controlsRef.current?.stop();
      void animate(progress, 0, { duration: GAUGE_RELEASE_MS / 1000 });
      void animate(tension, 0, {
        duration: TREMBLE_RELEASE_MS / 1000,
        ease: "easeOut",
      });
    },
  });

  const clearSuppression = useCallback(() => {
    stampGestureRef.current = null;
    ignoreClickRef.current = false;
    if (ignoreTimerRef.current !== null) clearTimeout(ignoreTimerRef.current);
    ignoreTimerRef.current = null;
  }, []);

  const ignoreReleaseClick = () => {
    clearSuppression();
    ignoreClickRef.current = true;
    ignoreTimerRef.current = setTimeout(() => {
      ignoreClickRef.current = false;
      ignoreTimerRef.current = null;
    }, RELEASE_CLICK_WINDOW_MS);
  };

  useEffect(() => {
    // 작성 상태로 돌아가면(찍기 취소) 게이지를 비운다.
    if (!stamped) {
      clearSuppression();
      progress.set(0);
    }
  }, [stamped, progress, clearSuppression]);

  useEffect(
    () => () => {
      controlsRef.current?.stop();
      clearSuppression();
    },
    [clearSuppression],
  );

  // 클릭은 기본적으로 전송이다(스크린리더, 음성 제어는 누름 없이 click만 보낼 수 있다).
  // 도장을 찍은 제스처의 해제가 만드는 입력만 무시한다.
  const stampedHandlers = {
    onPointerDown: clearSuppression,
    // 누른 채 밖에 나갔다 돌아와 떼도 해제 click이 오므로 pointerleave에서는 기억을 지우지 않는다.
    // 밖에서 떼어 남은 기억은 다음 pointerdown이 지운다.
    onPointerUp: () => {
      if (stampGestureRef.current === "pointer") ignoreReleaseClick();
    },
    onPointerCancel: () => {
      if (stampGestureRef.current === "pointer") clearSuppression();
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (!event.repeat) {
        // 찍은 키를 누른 채 다른 키를 눌러도 그 키의 반복 keydown은 계속 막아야 한다.
        const gesture = stampGestureRef.current;
        if (gesture === null || event.key === gesture) clearSuppression();
        return;
      }
      // Enter는 누르고 있는 동안 반복되는 keydown마다 click을 만든다.
      if (event.key === "Enter" && stampGestureRef.current === "Enter") {
        event.preventDefault();
      }
    },
    onKeyUp: (event: KeyboardEvent) => {
      if (event.key !== stampGestureRef.current) return;
      // Space는 keyup에서 click을 만든다.
      if (event.key === " ") ignoreReleaseClick();
      else clearSuppression();
    },
    onBlur: () => {
      if (stampGestureRef.current !== null) clearSuppression();
    },
    onClick: () => {
      if (ignoreClickRef.current) {
        clearSuppression();
        return;
      }
      onSend();
    },
  };

  const labelFade = { duration: reduced ? 0 : GAUGE_FADE_MS / 1000 };

  return (
    <>
      <m.div
        className="mt-auto"
        style={reduced ? undefined : { x: shiftX, y: shiftY, scale }}
      >
        <Button
          disabled={stamped ? sendDisabled : disabled}
          aria-describedby={stamped ? undefined : hintId}
          data-pressing={isPressing}
          className="relative touch-none overflow-hidden select-none [-webkit-touch-callout:none]"
          {...(stamped ? stampedHandlers : handlers)}
        >
          <m.span
            aria-hidden="true"
            style={{ scaleX: progress }}
            initial={false}
            animate={{ opacity: stamped ? 0 : 1 }}
            transition={labelFade}
            className="absolute inset-0 origin-left bg-logo-red"
          />
          <span className="relative grid place-items-center">
            <m.span
              aria-hidden={stamped}
              initial={false}
              animate={{ opacity: stamped ? 0 : 1 }}
              transition={labelFade}
              className="col-start-1 row-start-1"
            >
              {label}
            </m.span>
            <m.span
              aria-hidden={!stamped}
              initial={false}
              animate={{ opacity: stamped ? 1 : 0 }}
              transition={labelFade}
              className="col-start-1 row-start-1"
            >
              {stampedLabel}
            </m.span>
          </span>
        </Button>
      </m.div>
      {stamped ? (
        <p role="status" className="sr-only">
          {stampedNotice}
        </p>
      ) : (
        <p id={hintId} className="sr-only">
          {hint}
        </p>
      )}
    </>
  );
};

export default LongPressStampButton;
