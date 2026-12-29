import { act, render, screen } from "@testing-library/react";
import type * as MotionReact from "motion/react";
import { domAnimation, LazyMotion, processFrame } from "motion/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import {
  IMPACT_RING_DURATION_MS,
  STAMP_FALL_MS,
} from "../../constants/effects";
import StampOverlay from "./StampOverlay";

// motion의 모션 줄이기 판정은 모듈 로드 때 한 번 정해져 matchMedia를 바꿔도 따라오지 않으므로 훅을 대체한다.
const reducedMotion = vi.hoisted(() => ({ value: false }));
vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof MotionReact>()),
  useReducedMotion: () => reducedMotion.value,
}));

const mockReducedMotion = (reduced: boolean) => {
  reducedMotion.value = reduced;
};

const FRAME_MS = 16;
const EFFECT_END_MS = STAMP_FALL_MS + IMPACT_RING_DURATION_MS + 200;

// motion은 가짜 타이머 전에 걸어 둔 실제 requestAnimationFrame을 기다릴 수 있어 프레임을 직접 처리하고,
// 애니메이션 완료 콜백이 Promise로 이어지므로 프레임마다 마이크로태스크까지 비운다.
const advanceFrames = async (ms: number) => {
  for (let elapsed = 0; elapsed < ms; elapsed += FRAME_MS) {
    await act(async () => {
      vi.advanceTimersByTime(FRAME_MS);
      processFrame();
    });
  }
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

it("도장이 닿으면 충격 링이 생기고 onImpact가 한 번 호출된다", async () => {
  mockReducedMotion(false);
  const onImpact = vi.fn();
  const { container } = render(
    <LazyMotion features={domAnimation}>
      <StampOverlay title="도장" onImpact={onImpact} />
    </LazyMotion>,
  );
  expect(screen.getByRole("img", { name: "도장" })).toBeInTheDocument();
  expect(container.querySelector("span.border-tomato")).toBeNull();

  await advanceFrames(EFFECT_END_MS);

  expect(onImpact).toHaveBeenCalledTimes(1);
  expect(container.querySelector("span.border-tomato")).not.toBeNull();
});

it("모션 줄이기 설정이면 효과 없이 바로 찍힌 모습이다", async () => {
  mockReducedMotion(true);
  const onImpact = vi.fn();
  const { container } = render(
    <LazyMotion features={domAnimation}>
      <StampOverlay title="도장" onImpact={onImpact} />
    </LazyMotion>,
  );
  expect(screen.getByRole("img", { name: "도장" })).toBeInTheDocument();
  await advanceFrames(EFFECT_END_MS);

  expect(onImpact).not.toHaveBeenCalled();
  expect(container.querySelector("span.border-tomato")).toBeNull();
});
