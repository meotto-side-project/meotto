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
import { resetStampMockState } from "@/mocks/handlers/stamp";
import { server } from "@/mocks/server";

import { LONG_PRESS_DURATION_MS } from "../../constants/compose";
import { STAMP_ENDPOINTS } from "../../constants/url";
import type { SendStampRequest } from "../../schemas/stamp";
import StampComposeScreen, {
  type StampComposeReceiver,
  type StampContent,
} from "./StampComposeScreen";

const back = vi.fn<() => void>();
const replace = vi.fn<(path: string) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), back, replace }),
}));

type ScreenProps = Parameters<typeof StampComposeScreen>[0];

const toMemberRequest = vi.fn((content: StampContent): SendStampRequest => ({
  receiverId: 3,
  ...content,
}));

const defaultReceiver: StampComposeReceiver = {
  nickname: "이토마",
  toRequest: toMemberRequest,
};

const renderScreen = (props: Partial<ScreenProps> = {}) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <StampComposeScreen
        receiver={"receiver" in props ? props.receiver : defaultReceiver}
        {...props}
      />
    </QueryClientProvider>,
  );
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

beforeEach(() => {
  back.mockClear();
  replace.mockClear();
  toMemberRequest.mockClear();
  resetStampMockState();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("받는 사람이 없으면 헤더 이름, 작성 영역, 버튼 대신 fallback을 보여준다", () => {
  // fallback(로딩, 실패)은 회원 화면에서 쓰고, 회원은 backFallbackPath로 홈을 넘긴다.
  renderScreen({
    receiver: undefined,
    fallback: <p>대체 내용</p>,
    backFallbackPath: "/",
  });

  expect(screen.getByText("대체 내용")).toBeInTheDocument();
  expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("group", { name: "칭찬 키워드" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "꾹 눌러서 토마토찍기" }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "뒤로가기" })).toBeInTheDocument();
});

it("toRequest에 칩 순서로 정렬한 키워드와 메시지를 넘기고 그 결과를 전송한 뒤 onSent에 함께 준다", async () => {
  const requests: unknown[] = [];
  server.use(
    http.post(apiUrl(STAMP_ENDPOINTS.send), async ({ request }) => {
      requests.push(await request.json());
      return HttpResponse.json(
        { id: 7, createdAt: "2026-12-22T10:00:00", viewKey: null },
        { status: 201 },
      );
    }),
  );
  const onSent = vi.fn();
  const user = userEvent.setup({ delay: null });
  renderScreen({ onSent });

  await user.click(screen.getByRole("button", { name: "귀여워요" }));
  await user.click(screen.getByRole("button", { name: "다정해요" }));
  await user.type(messageBox(), "고마워");
  stamp();
  await user.click(sendButton());

  await waitFor(() => expect(onSent).toHaveBeenCalledTimes(1));
  const expectedRequest = {
    receiverId: 3,
    keywords: ["다정해요", "귀여워요"],
    message: "고마워",
  };
  expect(toMemberRequest).toHaveBeenCalledWith({
    keywords: ["다정해요", "귀여워요"],
    message: "고마워",
  });
  expect(requests).toEqual([expectedRequest]);
  expect(onSent).toHaveBeenCalledWith(
    { id: 7, createdAt: "2026-12-22T10:00:00", viewKey: null },
    expectedRequest,
  );
});

it("키워드가 있고 메시지가 공백뿐이면 toRequest에 message를 undefined로 넘긴다", async () => {
  const user = userEvent.setup({ delay: null });
  renderScreen();

  await user.click(screen.getByRole("button", { name: "다정해요" }));
  await user.type(messageBox(), "   ");
  stamp();
  await user.click(sendButton());

  await waitFor(() => expect(toMemberRequest).toHaveBeenCalledTimes(1));
  expect(toMemberRequest).toHaveBeenCalledWith({
    keywords: ["다정해요"],
    message: undefined,
  });
});

it("전송 실패 시 getErrorMessage가 돌려준 문구를 토스트로 보여준다", async () => {
  server.use(
    http.post(apiUrl(STAMP_ENDPOINTS.send), () =>
      HttpResponse.json({ name: "INTERNAL", message: "x" }, { status: 500 }),
    ),
  );
  const getErrorMessage = vi.fn(() => "맞춤 오류 문구");
  const user = userEvent.setup({ delay: null });
  renderScreen({ getErrorMessage });

  await user.click(screen.getByRole("button", { name: "다정해요" }));
  stamp();
  await user.click(sendButton());

  expect(await screen.findByText("맞춤 오류 문구")).toBeInTheDocument();
  expect(getErrorMessage).toHaveBeenCalledWith(expect.any(Error));
  expect(sendButton()).toBeEnabled();
});

it("이력이 없고 backFallbackPath가 있으면 그 경로로 replace한다", async () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(1);
  const user = userEvent.setup();
  renderScreen({ backFallbackPath: "/fallback" });

  await user.click(screen.getByRole("button", { name: "뒤로가기" }));

  expect(replace).toHaveBeenCalledWith("/fallback");
  expect(back).not.toHaveBeenCalled();
});

it("이력이 없고 backFallbackPath가 없으면 뒤로가기 버튼을 숨긴다", () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(1);
  renderScreen();

  expect(
    screen.queryByRole("button", { name: "뒤로가기" }),
  ).not.toBeInTheDocument();
});

it("이력이 없어도 도장을 찍으면 뒤로가기가 보이고 누르면 도장만 취소한다", async () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(1);
  const user = userEvent.setup({ delay: null });
  renderScreen();

  await user.click(screen.getByRole("button", { name: "다정해요" }));
  stamp();
  await user.click(screen.getByRole("button", { name: "뒤로가기" }));

  expect(
    screen.queryByRole("img", { name: "토마토 도장" }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "다정해요" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(
    screen.queryByRole("button", { name: "뒤로가기" }),
  ).not.toBeInTheDocument();
  expect(back).not.toHaveBeenCalled();
  expect(replace).not.toHaveBeenCalled();
});

it("이력이 있으면 backFallbackPath가 없어도 뒤로가기를 보여 주고 이전 화면으로 간다", async () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(2);
  const user = userEvent.setup();
  renderScreen();

  await user.click(await screen.findByRole("button", { name: "뒤로가기" }));

  expect(back).toHaveBeenCalledTimes(1);
});

it("전송에 성공한 뒤에는 뒤로가기가 도장을 취소하지 않고 이전 화면으로 간다", async () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(2);
  const onSent = vi.fn();
  const user = userEvent.setup({ delay: null });
  renderScreen({ onSent });

  await user.click(screen.getByRole("button", { name: "다정해요" }));
  stamp();
  await user.click(sendButton());
  await waitFor(() => expect(onSent).toHaveBeenCalledTimes(1));
  expect(sendButton()).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "뒤로가기" }));

  expect(back).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("img", { name: "토마토 도장" })).toBeInTheDocument();
});
