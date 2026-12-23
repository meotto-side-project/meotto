import { render, screen, waitFor } from "@testing-library/react";
import type * as MotionReact from "motion/react";
import { domAnimation, LazyMotion } from "motion/react";
import { expect, it, vi } from "vitest";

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

  await waitFor(() => expect(onImpact).toHaveBeenCalledTimes(1));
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
  await new Promise((resolve) => setTimeout(resolve, 600));
  expect(onImpact).not.toHaveBeenCalled();
  expect(container.querySelector("span.border-tomato")).toBeNull();
});
