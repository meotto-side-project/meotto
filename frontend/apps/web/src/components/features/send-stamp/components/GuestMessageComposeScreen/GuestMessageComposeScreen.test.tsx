import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { SHARE_LINK_MOCK_TOKENS } from "@/mocks/handlers/shareLink";
import { resetStampMockState } from "@/mocks/handlers/stamp";
import { server } from "@/mocks/server";

import {
  LONG_PRESS_DURATION_MS,
  STAMP_KEYWORDS,
} from "../../constants/compose";
import { stampQueryKeys } from "../../constants/queryKeys";
import { SENT_STAMP_STORAGE_KEYS } from "../../constants/storage";
import { STAMP_ENDPOINTS } from "../../constants/url";
import GuestMessageComposeScreen from "./GuestMessageComposeScreen";

const back = vi.fn<() => void>();
const replace = vi.fn<(path: string) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), back, replace }),
}));

const renderScreen = (token: string = SHARE_LINK_MOCK_TOKENS.valid) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <GuestMessageComposeScreen token={token} receiverNickname="멋토" />
    </QueryClientProvider>,
  );
  return client;
};

const stampButton = () =>
  screen.getByRole("button", { name: "꾹 눌러서 토마토찍기" });
const sendButton = () => screen.getByRole("button", { name: "편지 보내기" });
const messageBox = () =>
  screen.getByRole("textbox", {
    name: "칭찬 한 마디를 직접 남겨보세요! (선택)",
  });

// userEvent는 가짜 타이머에서 멈추므로 시간 경과가 필요한 롱프레스 구간만 fireEvent로 보낸다.
const stamp = () => {
  const button = stampButton();
  vi.useFakeTimers();
  fireEvent.pointerDown(button, { button: 0 });
  act(() => {
    vi.advanceTimersByTime(LONG_PRESS_DURATION_MS);
  });
  fireEvent.pointerUp(button);
  vi.useRealTimers();
};

// 본문만 기록하고 아무것도 돌려주지 않아 기본 stamp 목 핸들러가 응답하게 한다.
const captureRequests = () => {
  const requests: unknown[] = [];
  server.use(
    http.post(apiUrl(STAMP_ENDPOINTS.send), async ({ request }) => {
      requests.push(await request.clone().json());
    }),
  );
  return requests;
};

const prepareAndStamp = async (token?: string) => {
  const user = userEvent.setup({ delay: null });
  const client = renderScreen(token);
  await user.click(screen.getByRole("button", { name: "다정해요" }));
  await user.type(messageBox(), "고마워");
  stamp();
  return { user, client };
};

beforeEach(() => {
  back.mockClear();
  replace.mockClear();
  resetStampMockState();
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("공유한 회원의 이름을 To 헤더로 보여주고 친구 선택 없이 바로 작성할 수 있다", () => {
  renderScreen();

  expect(
    screen.getByRole("heading", { name: /To\s*멋토/ }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("dialog", { name: "친구" }),
  ).not.toBeInTheDocument();
  const group = screen.getByRole("group", { name: "칭찬 키워드" });
  expect(
    Array.from(group.querySelectorAll("button")).map((b) => b.textContent),
  ).toEqual([...STAMP_KEYWORDS]);
  expect(messageBox()).toBeEnabled();
  expect(stampButton()).toBeDisabled();
});

it("롱프레스 후 편지 보내기를 누르면 shareLinkToken을 담고 receiverId 없이 전송한다", async () => {
  const requests = captureRequests();
  const { user } = await prepareAndStamp();

  await user.click(sendButton());

  await waitFor(() => expect(replace).toHaveBeenCalled());
  expect(requests).toEqual([
    {
      shareLinkToken: SHARE_LINK_MOCK_TOKENS.valid,
      keywords: ["다정해요"],
      message: "고마워",
    },
  ]);
  expect(requests[0]).not.toHaveProperty("receiverId");
});

it("전송에 성공하면 내용은 캐시에, viewKey는 sessionStorage에 두고 비회원 전달 완료 화면으로 replace한다", async () => {
  server.use(
    http.post(apiUrl(STAMP_ENDPOINTS.send), () =>
      HttpResponse.json(
        { id: 7, createdAt: "2026-12-22T10:00:00", viewKey: "key-1" },
        { status: 201 },
      ),
    ),
  );
  const { user, client } = await prepareAndStamp();

  await user.click(sendButton());

  // 정확히 일치해야 하므로 주소에 viewKey가 섞이면 실패한다.
  await waitFor(() =>
    expect(replace).toHaveBeenCalledWith(
      `/send-stamp/guest/${SHARE_LINK_MOCK_TOKENS.valid}/complete/7`,
    ),
  );
  expect(replace).toHaveBeenCalledTimes(1);
  expect(client.getQueryData(stampQueryKeys.sent("guest", 7))).toEqual({
    id: 7,
    receiverNickname: "멋토",
    keywords: ["다정해요"],
    message: "고마워",
    createdAt: "2026-12-22T10:00:00",
  });
  expect(
    window.sessionStorage.getItem(SENT_STAMP_STORAGE_KEYS.viewKey(7)),
  ).toBe("key-1");
  expect(window.sessionStorage).toHaveLength(1);
});

it("sessionStorage를 쓸 수 없어도 비회원 전달 완료 화면으로 replace한다", async () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("SecurityError");
  });
  const { user, client } = await prepareAndStamp();

  await user.click(sendButton());

  await waitFor(() =>
    expect(replace).toHaveBeenCalledWith(
      `/send-stamp/guest/${SHARE_LINK_MOCK_TOKENS.valid}/complete/1`,
    ),
  );
  expect(client.getQueryData(stampQueryKeys.sent("guest", 1))).toMatchObject({
    receiverNickname: "멋토",
  });
});

it("토큰에 URL 예약 문자가 있으면 전달 완료 경로에서 인코딩한다", async () => {
  server.use(
    http.post(apiUrl(STAMP_ENDPOINTS.send), () =>
      HttpResponse.json(
        { id: 1, createdAt: "2026-12-22T10:00:00", viewKey: "key-1" },
        { status: 201 },
      ),
    ),
  );
  const { user } = await prepareAndStamp("a/b?c");

  await user.click(sendButton());

  await waitFor(() =>
    expect(replace).toHaveBeenCalledWith(
      "/send-stamp/guest/a%2Fb%3Fc/complete/1",
    ),
  );
});

it.each([
  ["탈퇴한 회원의 링크(410)", SHARE_LINK_MOCK_TOKENS.withdrawn],
  ["존재하지 않는 링크(404)", "unknown-token"],
])(
  "%s면 링크가 만료되었다는 토스트를 보여주고 이동하지 않는다",
  async (_name, token) => {
    const { user } = await prepareAndStamp(token);

    await user.click(sendButton());

    expect(await screen.findByText("링크가 만료되었어요.")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  },
);

it("그 밖의 전송 실패는 기존 재시도 토스트를 보여준다", async () => {
  server.use(
    http.post(apiUrl(STAMP_ENDPOINTS.send), () =>
      HttpResponse.json({ name: "INTERNAL", message: "x" }, { status: 500 }),
    ),
  );
  const { user } = await prepareAndStamp();

  await user.click(sendButton());

  expect(
    await screen.findByText("잠시 후 다시 시도해 주세요."),
  ).toBeInTheDocument();
  expect(screen.queryByText("링크가 만료되었어요.")).not.toBeInTheDocument();
  expect(sendButton()).toBeEnabled();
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
        { id: 9, createdAt: "2026-12-22T10:00:00", viewKey: "key-1" },
        { status: 201 },
      );
    }),
  );
  const { user } = await prepareAndStamp();

  await user.click(sendButton());
  await waitFor(() => expect(sendButton()).toBeDisabled());
  await user.click(sendButton());
  release();

  await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
  expect(requests).toHaveLength(1);
  expect(sendButton()).toBeDisabled();
});

it("이력이 있으면 뒤로가기 시 이전 화면으로 돌아간다", async () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(2);
  const user = userEvent.setup();
  renderScreen();

  await user.click(await screen.findByRole("button", { name: "뒤로가기" }));

  expect(back).toHaveBeenCalledTimes(1);
});

// 카톡 등에서 바로 들어오면 돌아갈 곳이 없다. 로그인이 필요한 홈으로 보내지 않고 버튼을 숨긴다.
it("이력이 없으면 뒤로가기 버튼을 숨긴다", () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(1);
  renderScreen();

  expect(
    screen.queryByRole("button", { name: "뒤로가기" }),
  ).not.toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});
