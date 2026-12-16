import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { useDebouncedValue } from "./useDebouncedValue";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

it("처음에는 초기 값을 바로 돌려준다", () => {
  const { result } = renderHook(() => useDebouncedValue("가", 300));

  expect(result.current).toBe("가");
});

it("지연 시간이 지난 뒤에 바뀐 값을 돌려준다", () => {
  const { result, rerender } = renderHook(
    ({ value }) => useDebouncedValue(value, 300),
    { initialProps: { value: "가" } },
  );

  rerender({ value: "가나" });
  expect(result.current).toBe("가");

  act(() => {
    vi.advanceTimersByTime(299);
  });
  expect(result.current).toBe("가");

  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(result.current).toBe("가나");
});

it("지연 중에 값이 다시 바뀌면 마지막 값만 반영한다", () => {
  const { result, rerender } = renderHook(
    ({ value }) => useDebouncedValue(value, 300),
    { initialProps: { value: "" } },
  );

  rerender({ value: "가" });
  act(() => {
    vi.advanceTimersByTime(200);
  });
  rerender({ value: "가나" });
  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(result.current).toBe("");

  act(() => {
    vi.advanceTimersByTime(100);
  });
  expect(result.current).toBe("가나");
});
