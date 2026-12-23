import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { domAnimation, LazyMotion } from "motion/react";
import { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import {
  LONG_PRESS_DURATION_MS,
  RELEASE_CLICK_WINDOW_MS,
} from "../../constants/compose";
import { SEND_STAMP_MESSAGES } from "../../constants/messages";
import LongPressStampButton from "./LongPressStampButton";

interface HarnessProps {
  onSend: () => void;
  sendDisabled?: boolean;
}

// 부모 화면처럼 롱프레스가 끝나면 찍힌 상태로 바꾼다.
const Harness = ({ onSend, sendDisabled = false }: HarnessProps) => {
  const [stamped, setStamped] = useState(false);
  return (
    <LazyMotion features={domAnimation}>
      <LongPressStampButton
        label={SEND_STAMP_MESSAGES.stampButton}
        hint={SEND_STAMP_MESSAGES.stampHint}
        durationMs={LONG_PRESS_DURATION_MS}
        disabled={false}
        onComplete={() => setStamped(true)}
        stamped={stamped}
        stampedLabel={SEND_STAMP_MESSAGES.sendButton}
        stampedNotice={SEND_STAMP_MESSAGES.stamped}
        sendDisabled={sendDisabled}
        onSend={onSend}
      />
    </LazyMotion>
  );
};

const stampButton = () =>
  screen.getByRole("button", { name: SEND_STAMP_MESSAGES.stampButton });
const sendButton = () =>
  screen.getByRole("button", { name: SEND_STAMP_MESSAGES.sendButton });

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

// 버튼에 실제로 click이 전달됐는지 세어, 무시한 것인지 click이 없었던 것인지 구분한다.
const countClicks = (element: HTMLElement) => {
  const clicks = { count: 0 };
  element.addEventListener("click", () => {
    clicks.count += 1;
  });
  return clicks;
};

const renderHarness = (props: Partial<HarnessProps> = {}) => {
  const onSend = vi.fn<() => void>();
  render(<Harness onSend={onSend} {...props} />);
  return onSend;
};

const stampWithPointer = async (user: ReturnType<typeof setupUser>) => {
  await user.pointer({ keys: "[MouseLeft>]", target: stampButton() });
  await advance(LONG_PRESS_DURATION_MS);
  await user.pointer({ keys: "[/MouseLeft]", target: sendButton() });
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

it("포인터로 롱프레스를 끝내고 손을 떼면 그 click으로는 전송하지 않는다", async () => {
  const user = setupUser();
  const onSend = renderHarness();
  const clicks = countClicks(stampButton());

  await user.pointer({ keys: "[MouseLeft>]", target: stampButton() });
  await advance(LONG_PRESS_DURATION_MS);
  await user.pointer({ keys: "[/MouseLeft]", target: sendButton() });

  expect(clicks.count).toBe(1);
  expect(onSend).not.toHaveBeenCalled();
});

it("Space로 롱프레스를 끝내고 떼면 keyup이 만드는 click으로는 전송하지 않는다", async () => {
  const user = setupUser();
  const onSend = renderHarness();
  act(() => stampButton().focus());

  await user.keyboard("[Space>]");
  await advance(LONG_PRESS_DURATION_MS);
  await user.keyboard("[/Space]");
  // 브라우저는 Space keyup에서 click을 보내지만 userEvent는 keydown을 막으면 보내지 않으므로 직접 보낸다.
  fireEvent.click(sendButton());

  expect(onSend).not.toHaveBeenCalled();
});

it("Enter를 누른 채 반복 keydown이 와도 전송하지 않고, 떼고 새로 누르면 전송한다", async () => {
  const user = setupUser(LONG_PRESS_DURATION_MS);
  const onSend = renderHarness();
  act(() => stampButton().focus());
  const clicks = countClicks(stampButton());

  // 첫 keydown 뒤 1초가 지나 찍히고, 이어지는 두 번은 누르고 있는 동안의 반복 keydown이다.
  await user.keyboard("{Enter>3}");
  expect(sendButton()).toHaveFocus();
  expect(clicks.count).toBe(0);
  expect(onSend).not.toHaveBeenCalled();

  await user.keyboard("{/Enter}");
  expect(onSend).not.toHaveBeenCalled();

  await user.keyboard("{Enter}");
  expect(onSend).toHaveBeenCalledTimes(1);
});

it("찍힌 뒤 새로 누른 포인터 클릭은 한 번 전송한다", async () => {
  const user = setupUser();
  const onSend = renderHarness();

  await stampWithPointer(user);
  await user.click(sendButton());

  expect(onSend).toHaveBeenCalledTimes(1);
});

it("누름 없이 click만 와도(스크린리더, 음성 제어) 전송한다", async () => {
  const user = setupUser();
  const onSend = renderHarness();

  await stampWithPointer(user);
  // 보조 기술의 활성화는 pointerdown, keydown 없이 click만 보낼 수 있다. userEvent로는 이 입력을 만들 수 없다.
  fireEvent.click(sendButton());

  expect(onSend).toHaveBeenCalledTimes(1);
});

it("손을 뗄 때 click이 오지 않았어도 잠시 뒤의 click만 오는 입력은 전송한다", async () => {
  const user = setupUser();
  const onSend = renderHarness();

  await user.pointer({ keys: "[MouseLeft>]", target: stampButton() });
  await advance(LONG_PRESS_DURATION_MS);
  // 일부 모바일 브라우저는 길게 누른 뒤 손을 떼도 click을 보내지 않는다.
  fireEvent.pointerUp(sendButton());
  await advance(RELEASE_CLICK_WINDOW_MS);
  fireEvent.click(sendButton());

  expect(onSend).toHaveBeenCalledTimes(1);
});

it("전송을 막아 두면 클릭해도 전송하지 않는다", async () => {
  const user = setupUser();
  const onSend = renderHarness({ sendDisabled: true });

  await stampWithPointer(user);
  expect(sendButton()).toBeDisabled();
  await user.click(sendButton());
  fireEvent.click(sendButton());

  expect(onSend).not.toHaveBeenCalled();
});

it("누르기 시작할 때 터치가 붙잡은 포인터를 놓아 버튼 밖으로 나가는 것을 알 수 있게 한다", async () => {
  const user = setupUser();
  renderHarness();
  const button = stampButton();
  const releasePointerCapture = vi.fn<(pointerId: number) => void>();
  button.hasPointerCapture = () => true;
  button.releasePointerCapture = releasePointerCapture;

  await user.pointer({ keys: "[MouseLeft>]", target: button });

  expect(releasePointerCapture).toHaveBeenCalledTimes(1);
  expect(releasePointerCapture).toHaveBeenCalledWith(expect.any(Number));
});

it("버튼 안에서 조금 움직여도 롱프레스가 이어진다", async () => {
  const user = setupUser();
  renderHarness();
  const button = stampButton();

  await user.pointer([
    { keys: "[MouseLeft>]", target: button, coords: { x: 10, y: 10 } },
    { target: button, coords: { x: 14, y: 12 } },
  ]);
  await advance(LONG_PRESS_DURATION_MS);

  expect(sendButton()).toBe(button);
});

it("누른 채 버튼 밖으로 나가면 롱프레스가 취소된다", async () => {
  const user = setupUser();
  renderHarness();
  const button = stampButton();

  await user.pointer({ keys: "[MouseLeft>]", target: button });
  await user.pointer({ target: document.body });
  await advance(LONG_PRESS_DURATION_MS);

  expect(button).toHaveAttribute("data-pressing", "false");
  expect(
    screen.queryByRole("button", { name: SEND_STAMP_MESSAGES.sendButton }),
  ).not.toBeInTheDocument();
});
