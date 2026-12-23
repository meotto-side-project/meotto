"use client";

import {
  animate,
  type AnimationPlaybackControls,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useId, useRef } from "react";

import Button from "@/components/ui/Button/Button";

import {
  GAUGE_FADE_MS,
  GAUGE_RELEASE_MS,
  TREMBLE_MAX_SHIFT_PX,
  TREMBLE_MIN_SCALE,
  TREMBLE_RELEASE_MS,
} from "../../constants/effects";
import { useLongPress } from "../../hooks/useLongPress";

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

// 판정은 useLongPress, 이 컴포넌트는 게이지 표현을 맡는다.
// 찍힌 뒤에도 같은 버튼 요소를 유지해 게이지와 라벨이 끊김 없이 전환되게 한다.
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
  const armedRef = useRef(false);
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
    onComplete: () => {
      // 판정 타이머와 애니메이션의 오차를 없애 게이지가 가득 찬 채로 도장이 시작되게 한다.
      controlsRef.current?.stop();
      progress.set(1);
      void animate(tension, 0, {
        duration: TREMBLE_RELEASE_MS / 1000,
        ease: "easeOut",
      });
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

  useEffect(() => {
    armedRef.current = false;
    // 작성 상태로 돌아가면(찍기 취소) 게이지를 비운다.
    if (!stamped) progress.set(0);
  }, [stamped, progress]);

  useEffect(() => () => controlsRef.current?.stop(), []);

  // 롱프레스를 끝내고 손을 뗄 때 생기는 click과 Space keyup이 바로 전송되지 않도록,
  // 찍힌 뒤 새로 누른 입력만 전송으로 인정한다.
  const stampedHandlers = {
    onPointerDown: () => {
      armedRef.current = true;
    },
    onKeyDown: (event: { repeat: boolean }) => {
      if (!event.repeat) armedRef.current = true;
    },
    onClick: () => {
      if (!armedRef.current) return;
      armedRef.current = false;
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
