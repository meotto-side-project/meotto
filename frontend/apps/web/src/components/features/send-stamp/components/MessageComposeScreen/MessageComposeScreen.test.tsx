import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type * as MotionReact from "motion/react";
import { processFrame } from "motion/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { FRIEND_ENDPOINTS } from "@/lib/friends/constants/url";
import { apiUrl } from "@/mocks/apiUrl";
import { resetFriendsMockState } from "@/mocks/handlers/friends";
import { resetStampMockState } from "@/mocks/handlers/stamp";
import { server } from "@/mocks/server";

import {
  LONG_PRESS_DURATION_MS,
  MESSAGE_MAX_LENGTH,
  STAMP_KEYWORDS,
} from "../../constants/compose";
import {
  IMPACT_RING_DURATION_MS,
  STAMP_FALL_MS,
} from "../../constants/effects";
import { SENT_STAMP_STORAGE_KEY } from "../../constants/storage";
import { STAMP_ENDPOINTS } from "../../constants/url";
import type { SendStampResponse } from "../../schemas/stamp";
import MessageComposeScreen from "./MessageComposeScreen";

const back = vi.fn<() => void>();
const replace = vi.fn<(path: string) => void>();
// motion의 모션 줄이기 판정은 모듈 로드 때 한 번 정해져 matchMedia를 바꿔도 따라오지 않으므로 훅을 대체한다.
const reducedMotion = vi.hoisted(() => ({ value: false }));
vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof MotionReact>()),
  useReducedMotion: () => reducedMotion.value,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), back, replace }),
}));

interface RenderOptions {
  friendId?: string;
  onSent?: (response: SendStampResponse) => void;
}

const renderScreen = (options: RenderOptions = {}) => {
  const friendId = "friendId" in options ? options.friendId : "3";
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <MessageComposeScreen friendId={friendId} onSent={options.onSent} />
    </QueryClientProvider>,
  );
  return client;
};

const stampButton = () =>
  screen.getByRole("button", { name: "꾹 눌러서 토마토찍기" });
const messageBox = () =>
  screen.getByRole("textbox", {
    name: "칭찬 한 마디를 직접 남겨보세요! (선택)",
  });

beforeEach(() => {
  reducedMotion.value = false;
  back.mockClear();
  replace.mockClear();
  resetFriendsMockState();
  resetStampMockState();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("friendId의 친구 이름을 To 헤더로 보여준다", async () => {
  renderScreen({ friendId: "3" });

  expect(
    await screen.findByRole("heading", { name: /To\s*이토마/ }),
  ).toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});

it("키워드 칩 10개를 정해진 순서로 보여준다", async () => {
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  const group = screen.getByRole("group", { name: "칭찬 키워드" });
  const labels = Array.from(group.querySelectorAll("button")).map(
    (button) => button.textContent,
  );

  expect(labels).toEqual([...STAMP_KEYWORDS]);
  expect(labels).toHaveLength(10);
});

it("키워드를 개수 제한 없이 다중 선택하고 다시 눌러 해제한다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  for (const keyword of STAMP_KEYWORDS) {
    await user.click(screen.getByRole("button", { name: keyword }));
  }
  for (const keyword of STAMP_KEYWORDS) {
    expect(screen.getByRole("button", { name: keyword })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }

  await user.click(screen.getByRole("button", { name: "다정해요" }));
  expect(screen.getByRole("button", { name: "다정해요" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  expect(screen.getByRole("button", { name: "재미있어요" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

it("글자 수 카운터가 입력에 따라 갱신된다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  expect(screen.getByText("0/200")).toBeInTheDocument();
  await user.type(messageBox(), "안녕");

  expect(screen.getByText("2/200")).toBeInTheDocument();
});

it("200자를 넘는 입력은 막는다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  await user.click(messageBox());
  await user.paste("가".repeat(MESSAGE_MAX_LENGTH + 20));

  expect(messageBox()).toHaveValue("가".repeat(MESSAGE_MAX_LENGTH));
  expect(screen.getByText("200/200")).toBeInTheDocument();
});

it("키워드도 메시지도 없으면 버튼이 비활성이다", async () => {
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  expect(stampButton()).toBeDisabled();
});

it("키워드만 선택해도 버튼이 활성이고 해제하면 다시 비활성이다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  await user.click(screen.getByRole("button", { name: "다정해요" }));
  expect(stampButton()).toBeEnabled();

  await user.click(screen.getByRole("button", { name: "다정해요" }));
  expect(stampButton()).toBeDisabled();
});

it("메시지만 입력해도 버튼이 활성이다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  await user.type(messageBox(), "고마워");

  expect(stampButton()).toBeEnabled();
});

it("공백만 입력하면 메시지 없음으로 보고 버튼이 비활성이다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  await user.type(messageBox(), "   ");

  expect(stampButton()).toBeDisabled();
});

it.each([
  ["friendId가 없으면", undefined],
  ["friendId가 숫자가 아니면", "abc"],
  ["friendId가 0이면", "0"],
])("%s 친구 선택으로 replace한다", async (_name, friendId) => {
  renderScreen({ friendId });

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/send-stamp"));
});

it("friendId가 목록에 없으면 친구 선택으로 replace한다", async () => {
  renderScreen({ friendId: "999" });

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/send-stamp"));
});

it("친구 목록을 불러오지 못하면 오류 문구와 다시 시도를 보여준다", async () => {
  server.use(
    http.get(apiUrl(FRIEND_ENDPOINTS.list), () =>
      HttpResponse.json({ name: "INTERNAL", message: "x" }, { status: 500 }),
    ),
  );
  renderScreen();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "친구 목록을 불러오지 못했어요.",
  );
  expect(replace).not.toHaveBeenCalled();
});

it("이력이 있으면 뒤로가기 시 이전 화면으로 돌아간다", async () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(2);
  const user = userEvent.setup();
  renderScreen();

  await user.click(screen.getByRole("button", { name: "뒤로가기" }));

  expect(back).toHaveBeenCalledTimes(1);
});

it("이력이 없으면 뒤로가기 시 홈으로 이동한다", async () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(1);
  const user = userEvent.setup();
  renderScreen();

  await user.click(screen.getByRole("button", { name: "뒤로가기" }));

  expect(replace).toHaveBeenCalledWith("/");
  expect(back).not.toHaveBeenCalled();
});

const sendButton = () => screen.getByRole("button", { name: "편지 보내기" });

const FRAME_MS = 16;

// motion은 가짜 타이머 전에 걸어 둔 실제 requestAnimationFrame을 기다릴 수 있어 프레임을 직접 처리하고,
// 애니메이션 완료 콜백이 Promise로 이어지므로 프레임마다 마이크로태스크까지 비운다.
const advance = async (ms: number) => {
  for (let elapsed = 0; elapsed < ms; elapsed += FRAME_MS) {
    await act(async () => {
      vi.advanceTimersByTime(Math.min(FRAME_MS, ms - elapsed));
      processFrame();
    });
  }
};

const enableFakeTimers = () => {
  vi.useFakeTimers();
  // RTL은 jest 가짜 타이머일 때만 userEvent 뒤에 거는 setTimeout(0)을 진행시키므로 jest 이름으로 vitest 타이머를 알려 준다.
  vi.stubGlobal("jest", { advanceTimersByTime: vi.advanceTimersByTime });
};

const restoreRealTimers = () => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
};

const setupUser = () =>
  userEvent.setup({
    delay: null,
    advanceTimers: async (ms) => {
      await advance(ms);
    },
  });

type User = ReturnType<typeof setupUser>;

const press = (user: User, target: HTMLElement) =>
  user.pointer({ keys: "[MouseLeft>]", target });

const release = (user: User, target: HTMLElement) =>
  user.pointer({ keys: "[/MouseLeft]", target });

const stamp = async (user: User) => {
  const button = stampButton();
  enableFakeTimers();
  await press(user, button);
  await advance(LONG_PRESS_DURATION_MS);
  await release(user, button);
  restoreRealTimers();
};

const prepareAndStamp = async (options: RenderOptions = {}) => {
  const user = setupUser();
  renderScreen(options);
  await screen.findByRole("heading", { name: /이토마/ });
  await user.click(screen.getByRole("button", { name: "다정해요" }));
  await user.type(messageBox(), "고마워");
  await stamp(user);
  return user;
};

it("롱프레스를 1초 채우기 전에 손을 떼면 도장이 찍히지 않고 게이지가 리셋된다", async () => {
  const user = setupUser();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });
  await user.click(screen.getByRole("button", { name: "다정해요" }));

  enableFakeTimers();
  await press(user, stampButton());
  expect(stampButton()).toHaveAttribute("data-pressing", "true");
  await advance(LONG_PRESS_DURATION_MS - 100);
  await release(user, stampButton());
  await advance(LONG_PRESS_DURATION_MS);
  restoreRealTimers();

  expect(stampButton()).toHaveAttribute("data-pressing", "false");
  expect(
    screen.queryByRole("img", { name: "토마토 도장" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "편지 보내기" }),
  ).not.toBeInTheDocument();
});

it("롱프레스 중 포인터가 버튼을 벗어나면 처음부터 다시 해야 한다", async () => {
  const user = setupUser();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });
  await user.click(screen.getByRole("button", { name: "다정해요" }));

  enableFakeTimers();
  await press(user, stampButton());
  await user.pointer({ target: document.body });
  await advance(LONG_PRESS_DURATION_MS);
  restoreRealTimers();

  expect(stampButton()).toHaveAttribute("data-pressing", "false");
  expect(
    screen.queryByRole("button", { name: "편지 보내기" }),
  ).not.toBeInTheDocument();
});

it("롱프레스를 완료하면 도장이 찍히고 버튼이 편지 보내기로 바뀐다", async () => {
  await prepareAndStamp();

  expect(screen.getByRole("img", { name: "토마토 도장" })).toBeInTheDocument();
  expect(sendButton()).toBeEnabled();
  expect(
    screen.queryByRole("button", { name: "꾹 눌러서 토마토찍기" }),
  ).not.toBeInTheDocument();
});

it("완료해도 같은 버튼 요소가 유지되고 게이지는 가득 찬 채 남는다", async () => {
  const user = setupUser();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });
  await user.click(screen.getByRole("button", { name: "다정해요" }));
  const before = stampButton();
  const gauge = before.querySelector<HTMLElement>(
    "span[aria-hidden='true'].bg-logo-red",
  );
  expect(gauge).not.toBeNull();

  enableFakeTimers();
  await press(user, before);
  await advance(LONG_PRESS_DURATION_MS / 2);
  // motion은 scaleX가 1이면 transform을 "none"으로 쓴다. 절반일 때와 구분되는지 함께 확인한다.
  expect(gauge?.style.transform).toMatch(/^scaleX\(0\.\d+\)$/);
  await advance(LONG_PRESS_DURATION_MS / 2);
  await release(user, before);
  await advance(LONG_PRESS_DURATION_MS);
  restoreRealTimers();

  const after = sendButton();
  expect(after).toBe(before);
  expect(gauge?.style.transform).toBe("none");
});

it.each([
  ["모션 줄이기 설정이 아니면 도장이 닿을 때 충격 효과가 있다", false],
  ["모션 줄이기 설정이면 도장은 찍히되 충격 효과는 없다", true],
])("%s", async (_name, reduced) => {
  reducedMotion.value = reduced;
  const user = setupUser();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });
  await user.click(screen.getByRole("button", { name: "다정해요" }));

  enableFakeTimers();
  await press(user, stampButton());
  await advance(LONG_PRESS_DURATION_MS);
  await release(user, sendButton());
  await advance(STAMP_FALL_MS + IMPACT_RING_DURATION_MS);
  restoreRealTimers();

  expect(screen.getByRole("img", { name: "토마토 도장" })).toBeInTheDocument();
  expect(document.querySelector("span.border-tomato") === null).toBe(reduced);
});

it("롱프레스를 끝내며 손을 떼도 바로 전송되지 않고 새로 눌러야 전송된다", async () => {
  const sendRequests: Request[] = [];
  const onRequestStart = ({ request }: { request: Request }) => {
    if (
      request.method === "POST" &&
      request.url === apiUrl(STAMP_ENDPOINTS.send)
    ) {
      sendRequests.push(request);
    }
  };
  server.events.on("request:start", onRequestStart);
  const onSent = vi.fn();
  const user = setupUser();
  const client = renderScreen({ onSent });
  await screen.findByRole("heading", { name: /이토마/ });
  await user.click(screen.getByRole("button", { name: "다정해요" }));

  try {
    await stamp(user);
    // 전송은 클릭 즉시 뮤테이션을 만들므로, 손을 뗀 직후 뮤테이션이 없으면 전송이 시작되지 않은 것이다.
    expect(client.getMutationCache().getAll()).toHaveLength(0);
    expect(sendRequests).toHaveLength(0);
    expect(sendButton()).toBeEnabled();

    await user.click(sendButton());
    await waitFor(() => expect(onSent).toHaveBeenCalledTimes(1));
    expect(client.getMutationCache().getAll()).toHaveLength(1);
    expect(sendRequests).toHaveLength(1);
  } finally {
    server.events.removeListener("request:start", onRequestStart);
  }
});

it("찍힌 뒤에는 롱프레스 핸들러가 다시 동작하지 않는다", async () => {
  const user = await prepareAndStamp();
  const button = sendButton();

  enableFakeTimers();
  await press(user, button);
  expect(button).toHaveAttribute("data-pressing", "false");
  await advance(LONG_PRESS_DURATION_MS);
  restoreRealTimers();

  expect(button).toHaveAttribute("data-pressing", "false");
  expect(screen.getAllByRole("img", { name: "토마토 도장" })).toHaveLength(1);
});

it("키보드로 Enter를 1초 누르고 있어도 도장이 찍히고, 떼고 다시 누르면 전송된다", async () => {
  const onSent = vi.fn();
  const user = setupUser();
  renderScreen({ onSent });
  await screen.findByRole("heading", { name: /이토마/ });
  await user.click(screen.getByRole("button", { name: "다정해요" }));
  act(() => stampButton().focus());

  enableFakeTimers();
  await user.keyboard("{Enter>}");
  await advance(LONG_PRESS_DURATION_MS);
  await user.keyboard("{/Enter}");
  restoreRealTimers();

  expect(sendButton()).toHaveFocus();
  expect(screen.getByRole("img", { name: "토마토 도장" })).toBeInTheDocument();

  await user.keyboard("{Enter}");
  await waitFor(() => expect(onSent).toHaveBeenCalledTimes(1));
});

it("찍은 뒤에는 칩과 메시지를 수정할 수 없다", async () => {
  const user = await prepareAndStamp();

  await user.click(screen.getByRole("button", { name: "재미있어요" }));
  await user.type(messageBox(), "추가");

  expect(screen.getByRole("button", { name: "다정해요" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(screen.getByRole("button", { name: "재미있어요" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  expect(messageBox()).toHaveAttribute("readonly");
  expect(messageBox()).toHaveValue("고마워");
});

it("찍은 뒤 뒤로가기를 누르면 페이지를 떠나지 않고 도장이 취소되며 입력이 유지된다", async () => {
  const user = await prepareAndStamp();

  await user.click(screen.getByRole("button", { name: "뒤로가기" }));

  expect(back).not.toHaveBeenCalled();
  expect(replace).not.toHaveBeenCalled();
  expect(
    screen.queryByRole("img", { name: "토마토 도장" }),
  ).not.toBeInTheDocument();
  expect(stampButton()).toBeEnabled();
  expect(screen.getByRole("button", { name: "다정해요" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(messageBox()).toHaveValue("고마워");
  expect(messageBox()).not.toHaveAttribute("readonly");
});

it("편지 보내기가 성공하면 onSent를 응답과 함께 호출한다", async () => {
  const onSent = vi.fn();
  const user = await prepareAndStamp({ onSent });

  await user.click(sendButton());

  await waitFor(() =>
    expect(onSent).toHaveBeenCalledWith({
      id: 1,
      createdAt: expect.any(String),
    }),
  );
});

it("편지 보내기가 성공하면 보낸 내용을 저장하고 전달 완료 화면으로 replace한다", async () => {
  window.sessionStorage.clear();
  const user = await prepareAndStamp();

  await user.click(sendButton());

  await waitFor(() =>
    expect(replace).toHaveBeenCalledWith("/send-stamp/complete/1"),
  );
  const saved: unknown = JSON.parse(
    window.sessionStorage.getItem(SENT_STAMP_STORAGE_KEY(1)) ?? "null",
  );
  expect(saved).toEqual({
    id: 1,
    receiverNickname: "이토마",
    keywords: ["다정해요"],
    message: "고마워",
    createdAt: expect.any(String),
  });
});

it("보낸 내용을 저장하지 못하면 전달 토스트를 띄운 뒤 홈으로 replace한다", async () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("SecurityError");
  });
  const user = await prepareAndStamp();

  await user.click(sendButton());

  expect(await screen.findByText("토마토를 전달했어요!")).toBeInTheDocument();
  expect(sendButton()).toBeDisabled();
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"), {
    timeout: 3000,
  });
  expect(replace).not.toHaveBeenCalledWith("/send-stamp/complete/1");
});

it("전송 중에는 버튼이 비활성이고 재클릭해도 요청은 한 번만 간다", async () => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const requests: unknown[] = [];
  server.use(
    http.post(apiUrl(STAMP_ENDPOINTS.send), async ({ request }) => {
      requests.push(await request.json());
      await gate;
      return HttpResponse.json(
        { id: 9, createdAt: "2026-12-22T10:00:00" },
        { status: 201 },
      );
    }),
  );
  const onSent = vi.fn();
  const user = await prepareAndStamp({ onSent });

  await user.click(sendButton());
  await waitFor(() => expect(sendButton()).toBeDisabled());
  await user.click(sendButton());
  release();

  await waitFor(() => expect(onSent).toHaveBeenCalledTimes(1));
  expect(requests).toEqual([
    { receiverId: 3, keywords: ["다정해요"], message: "고마워" },
  ]);
  expect(sendButton()).toBeDisabled();
});

it("전송에 실패하면 토스트를 보여주고 다시 보낼 수 있다", async () => {
  server.use(
    http.post(apiUrl(STAMP_ENDPOINTS.send), () =>
      HttpResponse.json({ name: "INTERNAL", message: "x" }, { status: 500 }),
    ),
  );
  const onSent = vi.fn();
  const user = await prepareAndStamp({ onSent });

  await user.click(sendButton());

  expect(
    await screen.findByText("잠시 후 다시 시도해 주세요."),
  ).toBeInTheDocument();
  expect(onSent).not.toHaveBeenCalled();
  expect(sendButton()).toBeEnabled();
});

it("키워드가 없고 메시지가 공백이면 롱프레스를 시작할 수 없다", async () => {
  const user = setupUser();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });
  await user.type(messageBox(), "   ");

  enableFakeTimers();
  await press(user, stampButton());
  await advance(LONG_PRESS_DURATION_MS);
  restoreRealTimers();

  expect(stampButton()).toBeDisabled();
  expect(stampButton()).toHaveAttribute("data-pressing", "false");
  expect(
    screen.queryByRole("img", { name: "토마토 도장" }),
  ).not.toBeInTheDocument();
});
