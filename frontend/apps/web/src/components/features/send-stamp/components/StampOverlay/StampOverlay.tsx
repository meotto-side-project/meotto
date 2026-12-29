"use client";

import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useState } from "react";

import TomatoSymbol from "@/components/ui/TomatoSymbol/TomatoSymbol";

import {
  IMPACT_RING_DURATION_MS,
  IMPACT_RING_END_SCALE,
  STAMP_FALL_MS,
  STAMP_FALL_OFFSET_PX,
  STAMP_FALL_START_SCALE,
  STAMP_IMPACT_SCALE,
  STAMP_SETTLE_BOUNCE,
  STAMP_SETTLE_DURATION_S,
} from "../../constants/effects";

// 오른쪽 잎 때문에 그림 전체보다 빨간 몸통이 왼쪽으로 치우쳐 있어, 몸통이 가운데 오도록 그만큼 민다.
const STAMP_CLASS_NAME = "h-52 w-62 translate-x-3.5";

interface StampOverlayProps {
  title: string;
  // 도장이 닿는 순간(화면 흔들림 등 바깥 효과용).
  onImpact?: () => void;
}

// 메시지 위에 겹쳐 얹는 도장. 위에서 떨어져 닿는 순간 눌렸다가 스프링으로 튕겨 자리 잡는다.
const StampOverlay = ({ title, onImpact }: StampOverlayProps) => {
  const reduced = useReducedMotion();
  const [landed, setLanded] = useState(false);

  const handleLanded = () => {
    setLanded(true);
    onImpact?.();
  };

  // 모션 줄이기에서는 효과 없이 바로 찍힌 모습으로 둔다.
  if (reduced) {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center mix-blend-multiply">
        <TomatoSymbol title={title} className={STAMP_CLASS_NAME} />
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center mix-blend-multiply">
      <div className="relative">
        {/* 처음부터 보이게 해 완료 직후 빈 순간이 없게 한다. 반등은 낙하 속도를 이어받지 않게 velocity를 0으로 둔다. */}
        <m.div
          initial={{ y: -STAMP_FALL_OFFSET_PX, scale: STAMP_FALL_START_SCALE }}
          animate={
            landed ? { y: 0, scale: 1 } : { y: 0, scale: STAMP_IMPACT_SCALE }
          }
          transition={
            landed
              ? {
                  type: "spring",
                  duration: STAMP_SETTLE_DURATION_S,
                  bounce: STAMP_SETTLE_BOUNCE,
                  velocity: 0,
                }
              : { duration: STAMP_FALL_MS / 1000, ease: "easeIn" }
          }
          onAnimationComplete={landed ? undefined : handleLanded}
        >
          <TomatoSymbol title={title} className={STAMP_CLASS_NAME} />
        </m.div>
        {landed && (
          <m.span
            aria-hidden="true"
            initial={{ scale: 0.5, opacity: 1 }}
            animate={{ scale: IMPACT_RING_END_SCALE, opacity: 0 }}
            transition={{
              duration: IMPACT_RING_DURATION_MS / 1000,
              ease: "easeOut",
            }}
            className="pointer-events-none absolute top-1/2 left-1/2 -mt-24 -ml-24 size-48 rounded-full border-4 border-tomato"
          />
        )}
      </div>
    </div>
  );
};

export default StampOverlay;
