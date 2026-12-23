import { animate, useMotionValue } from "motion/react";

import { SHAKE_DISTANCE_PX, SHAKE_DURATION_MS } from "../constants/effects";

// 도장이 닿는 순간 대상 요소를 살짝 흔든다. 반환한 x, y를 motion 요소의 style에 연결한다.
export const useScreenShake = () => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const d = SHAKE_DISTANCE_PX;

  const shake = () => {
    const options = {
      duration: SHAKE_DURATION_MS / 1000,
      ease: "easeOut",
    } as const;
    void animate(x, [0, -d, d, -d / 2, 0], options);
    void animate(y, [0, d / 2, -d / 2, 0, 0], options);
  };

  return { x, y, shake };
};
