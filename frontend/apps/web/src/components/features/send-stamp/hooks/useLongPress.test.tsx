import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { LONG_PRESS_DURATION_MS } from "../constants/compose";
import { type LongPressSource, useLongPress } from "./useLongPress";

interface ProbeProps {
  disabled?: boolean;
  onComplete: (source: LongPressSource) => void;
  onStart: () => void;
  onCancel: () => void;
}

const Probe = (props: ProbeProps) => {
  const { isPressing, handlers } = useLongPress({
    durationMs: LONG_PRESS_DURATION_MS,
    ...props,
  });
  return (
    <button type="button" data-pressing={isPressing} {...handlers}>
      누르기
    </button>
  );
};

const button = () => screen.getByRole("button", { name: "누르기" });

const advance = async (ms: number) => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};

const setupUser = (delay: number | null = null) =>
  userEvent.setup({
    delay,
    advanceTimers: async (ms) => {
      await advance(ms);
    },
  });

const renderProbe = (disabled = false) => {
  const callbacks = {
    onComplete: vi.fn<(source: LongPressSource) => void>(),
    onStart: vi.fn<() => void>(),
    onCancel: vi.fn<() => void>(),
  };
  const view = render(<Probe disabled={disabled} {...callbacks} />);
  const setDisabled = (next: boolean) =>
    view.rerender(<Probe disabled={next} {...callbacks} />);
  return { ...callbacks, setDisabled };
};

beforeEach(() => {
  vi.useFakeTimers();
  // RTL은 jest 가짜 타이머일 때만 userEvent 뒤에 거는 setTimeout(0)을 진행시키므로 jest 이름으로 vitest 타이머를 알려 준다.
  vi.stubGlobal("jest", { advanceTimersByTime: vi.advanceTimersByTime });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("포인터를 durationMs 동안 누르고 있으면 시작과 완료를 한 번씩 알린다", async () => {
  const user = setupUser();
  const { onComplete, onStart, onCancel } = renderProbe();

  await user.pointer({ keys: "[MouseLeft>]", target: button() });
  expect(onStart).toHaveBeenCalledTimes(1);
  expect(button()).toHaveAttribute("data-pressing", "true");

  await advance(LONG_PRESS_DURATION_MS - 1);
  expect(onComplete).not.toHaveBeenCalled();

  await advance(1);
  expect(onComplete).toHaveBeenCalledTimes(1);
  expect(onComplete).toHaveBeenCalledWith("pointer");
  expect(onCancel).not.toHaveBeenCalled();
  expect(button()).toHaveAttribute("data-pressing", "false");
});

it("다 채우기 전에 떼면 완료하지 않고 취소를 알린다", async () => {
  const user = setupUser();
  const { onComplete, onCancel } = renderProbe();

  await user.pointer({ keys: "[MouseLeft>]", target: button() });
  await advance(LONG_PRESS_DURATION_MS - 1);
  await user.pointer({ keys: "[/MouseLeft]", target: button() });
  await advance(LONG_PRESS_DURATION_MS);

  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onComplete).not.toHaveBeenCalled();
  expect(button()).toHaveAttribute("data-pressing", "false");
});

it("누른 채 밖으로 나가면 취소한다", async () => {
  const user = setupUser();
  const { onComplete, onCancel } = renderProbe();

  await user.pointer({ keys: "[MouseLeft>]", target: button() });
  await user.pointer({ target: document.body });
  await advance(LONG_PRESS_DURATION_MS);

  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onComplete).not.toHaveBeenCalled();
});

it("pointercancel이 오면 취소한다", async () => {
  const user = setupUser();
  const { onComplete, onCancel } = renderProbe();

  await user.pointer({ keys: "[MouseLeft>]", target: button() });
  // 브라우저가 제스처를 가져갈 때 보내는 이벤트로, userEvent로는 만들 수 없다.
  fireEvent.pointerCancel(button());
  await advance(LONG_PRESS_DURATION_MS);

  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onComplete).not.toHaveBeenCalled();
});

it("누르는 중 포커스를 잃으면 취소한다", async () => {
  const user = setupUser();
  const { onComplete, onCancel } = renderProbe();
  act(() => button().focus());

  await user.keyboard("{Enter>}");
  act(() => button().blur());
  await advance(LONG_PRESS_DURATION_MS);

  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onComplete).not.toHaveBeenCalled();
});

it("주 버튼이 아닌 포인터로는 시작하지 않는다", async () => {
  const user = setupUser();
  const { onComplete, onStart } = renderProbe();

  await user.pointer({ keys: "[MouseRight>]", target: button() });
  await advance(LONG_PRESS_DURATION_MS);

  expect(onStart).not.toHaveBeenCalled();
  expect(onComplete).not.toHaveBeenCalled();
  expect(button()).toHaveAttribute("data-pressing", "false");
});

it.each([
  ["Enter", "{Enter>}", "Enter"],
  ["Space", "[Space>]", " "],
] as const)(
  "%s를 누르고 있으면 완료하고 그 키를 입력 종류로 넘긴다",
  async (_, press, source) => {
    const user = setupUser();
    const { onComplete, onStart } = renderProbe();
    act(() => button().focus());

    await user.keyboard(press);
    expect(onStart).toHaveBeenCalledTimes(1);
    await advance(LONG_PRESS_DURATION_MS);

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(source);
  },
);

it("키를 다 채우기 전에 떼면 취소한다", async () => {
  const user = setupUser();
  const { onComplete, onCancel } = renderProbe();
  act(() => button().focus());

  await user.keyboard("[Space>]");
  await advance(LONG_PRESS_DURATION_MS - 1);
  await user.keyboard("[/Space]");
  await advance(LONG_PRESS_DURATION_MS);

  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onComplete).not.toHaveBeenCalled();
});

it("키 반복 keydown은 타이머를 다시 시작하지 않는다", async () => {
  const half = LONG_PRESS_DURATION_MS / 2;
  const user = setupUser(half);
  const { onComplete, onStart } = renderProbe();
  act(() => button().focus());

  // 첫 keydown 뒤 절반이 지나 반복 keydown이 온다.
  await user.keyboard("{Enter>2}");
  expect(onStart).toHaveBeenCalledTimes(1);

  await advance(half);
  expect(onComplete).toHaveBeenCalledTimes(1);
  expect(onStart).toHaveBeenCalledTimes(1);
});

it("막혀 있으면 포인터와 키 모두 시작하지 않는다", async () => {
  const user = setupUser();
  const { onComplete, onStart } = renderProbe(true);

  await user.pointer({ keys: "[MouseLeft>]", target: button() });
  await user.pointer({ keys: "[/MouseLeft]", target: button() });
  act(() => button().focus());
  await user.keyboard("{Enter>}");
  await advance(LONG_PRESS_DURATION_MS);

  expect(onStart).not.toHaveBeenCalled();
  expect(onComplete).not.toHaveBeenCalled();
  expect(button()).toHaveAttribute("data-pressing", "false");
});

it("누르는 중에 막히면 시간이 다 차도 완료하지 않는다", async () => {
  const user = setupUser();
  const { onComplete, setDisabled } = renderProbe();

  await user.pointer({ keys: "[MouseLeft>]", target: button() });
  setDisabled(true);
  expect(button()).toHaveAttribute("data-pressing", "false");
  await advance(LONG_PRESS_DURATION_MS);

  expect(onComplete).not.toHaveBeenCalled();
});

it("길게 눌러 뜨는 컨텍스트 메뉴를 막는다", () => {
  renderProbe();

  expect(fireEvent.contextMenu(button())).toBe(false);
});

it("누를 때 버튼이 포인터를 붙잡고 있으면 놓아 준다", async () => {
  const user = setupUser();
  renderProbe();
  const target = button();
  const releasePointerCapture = vi.fn<(pointerId: number) => void>();
  target.hasPointerCapture = () => true;
  target.releasePointerCapture = releasePointerCapture;

  await user.pointer({ keys: "[MouseLeft>]", target });

  expect(releasePointerCapture).toHaveBeenCalledTimes(1);
  expect(releasePointerCapture).toHaveBeenCalledWith(expect.any(Number));
});
