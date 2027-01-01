import {
  focusManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Activity, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { resetStampMockState, SENT_STAMP_MOCKS } from "@/mocks/handlers/stamp";
import { server } from "@/mocks/server";

import { stampQueryKeys } from "../../constants/queryKeys";
import { STAMP_ENDPOINTS } from "../../constants/url";
import type { SentStamp, StampSender } from "../../schemas/sentStamp";
import {
  isSentStampConfirmed,
  markSentStampConfirmed,
  readSentStampViewKey,
  saveSentStampViewKey,
} from "../../utils/sentStampStorage";
import SendCompleteScreen from "./SendCompleteScreen";

const replace = vi.fn<(path: string) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn(), replace }),
}));

const GUEST_HOME = "/send/token-1/done";
const STAMP_ID = 12;
const TITLE = "토마토를 전달했어요!";

const sentStamp: SentStamp = {
  id: STAMP_ID,
  createdAt: "2026-09-20T10:00:00",
  receiverNickname: "이토마",
  keywords: ["재미있어요", "다정해요"],
  message: "늘 먼저 하는 모습이 멋있어",
};

const createClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

// 앱 기본값처럼 재시도를 켜되 기다리는 시간만 없앤다.
const createRetryingClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: 3, retryDelay: 0 } },
  });

const seed = (client: QueryClient, sender: StampSender = "member") =>
  client.setQueryData(stampQueryKeys.sent(sender, STAMP_ID), sentStamp);

const seededClient = (sender?: StampSender) => {
  const client = createClient();
  seed(client, sender);
  return client;
};

const withClient = (client: QueryClient, children: ReactNode) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

const memberScreen = (stampId = String(STAMP_ID)) => (
  <SendCompleteScreen stampId={stampId} sender="member" homePath="/" />
);

const guestScreen = (stampId = String(STAMP_ID)) => (
  <SendCompleteScreen stampId={stampId} sender="guest" homePath={GUEST_HOME} />
);

const renderScreen = (client: QueryClient, screenNode: ReactNode) =>
  render(withClient(client, screenNode));

let requestedUrls: string[] = [];
const recordRequest = ({ request }: { request: Request }) => {
  requestedUrls.push(request.url);
};

const respond = (...responses: (() => Response)[]) => {
  let index = 0;
  server.use(
    http.get(apiUrl(STAMP_ENDPOINTS.detail(STAMP_ID)), () => {
      const next = responses[Math.min(index, responses.length - 1)];
      index += 1;
      return next?.();
    }),
  );
};

const ok = () => HttpResponse.json(sentStamp);
const notFound = () =>
  HttpResponse.json({ name: "STAMP_NOT_FOUND", message: "x" }, { status: 404 });
const serverError = () =>
  HttpResponse.json({ name: "INTERNAL", message: "x" }, { status: 500 });

const confirmButton = () => screen.getByRole("button", { name: "확인" });
const retryButton = () => screen.getByRole("button", { name: "다시 시도" });
const title = () => screen.queryByRole("heading", { name: TITLE });

beforeEach(() => {
  replace.mockClear();
  window.sessionStorage.clear();
  resetStampMockState();
  requestedUrls = [];
  server.events.on("request:start", recordRequest);
  // jsdom의 history는 테스트끼리 공유되므로 표시 없는 항목에서 시작한다.
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  server.events.removeListener("request:start", recordRequest);
  focusManager.setFocused(undefined);
  vi.restoreAllMocks();
});

it("캐시에 내용이 있으면 요청 없이 바로 날짜, To 받는 사람, 키워드, 메시지를 보여준다", () => {
  renderScreen(seededClient(), memberScreen());

  expect(title()).toBeInTheDocument();
  expect(screen.getByText("2026. 09. 20")).toBeInTheDocument();
  expect(screen.getByText("To")).toBeInTheDocument();
  expect(screen.getByText("이토마")).toBeInTheDocument();
  expect(
    screen.getAllByRole("listitem").map((item) => item.textContent),
  ).toEqual(["재미있어요", "다정해요"]);
  expect(screen.getByText("늘 먼저 하는 모습이 멋있어")).toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
  expect(requestedUrls).toEqual([]);
});

it("회원은 캐시가 없으면 불러오는 중을 보여준 뒤 서버에서 받은 내용을 보여준다", async () => {
  const { member } = SENT_STAMP_MOCKS;
  renderScreen(createClient(), memberScreen(String(member.id)));

  expect(screen.getByRole("status")).toHaveTextContent("불러오는 중이에요.");
  expect(title()).not.toBeInTheDocument();

  expect(await screen.findByText(member.message)).toBeInTheDocument();
  expect(title()).toBeInTheDocument();
  expect(screen.getByText(member.receiverNickname)).toBeInTheDocument();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(requestedUrls).toEqual([apiUrl(STAMP_ENDPOINTS.detail(member.id))]);
  expect(replace).not.toHaveBeenCalled();
});

it("비회원은 캐시가 없으면 저장된 viewKey를 쿼리에 실어 조회한다", async () => {
  const { guest } = SENT_STAMP_MOCKS;
  saveSentStampViewKey(guest.id, guest.viewKey);
  renderScreen(createClient(), guestScreen(String(guest.id)));

  expect(await screen.findByText(guest.receiverNickname)).toBeInTheDocument();
  expect(requestedUrls).toHaveLength(1);
  expect(new URL(requestedUrls[0] ?? "").searchParams.get("viewKey")).toBe(
    guest.viewKey,
  );
});

it("비회원은 캐시도 viewKey도 없으면 요청 없이 비회원 홈으로 replace한다", async () => {
  renderScreen(createClient(), guestScreen());

  await waitFor(() => expect(replace).toHaveBeenCalledWith(GUEST_HOME));
  expect(requestedUrls).toEqual([]);
  expect(title()).not.toBeInTheDocument();
});

it("회원 화면은 비회원으로 보낸 편지의 캐시를 쓰지 않는다", async () => {
  respond(notFound);
  renderScreen(seededClient("guest"), memberScreen());

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(title()).not.toBeInTheDocument();
});

it("404면 재시도 없이 한 번만 요청하고 홈으로 replace한다", async () => {
  respond(notFound);
  renderScreen(createRetryingClient(), memberScreen());

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(requestedUrls).toHaveLength(1);
  expect(replace).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("404였던 편지를 다시 열면 남은 결과로 홈에 보내지 않고 새로 조회한다", async () => {
  respond(notFound, ok);
  const client = createClient();
  const first = renderScreen(client, memberScreen());
  await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
  first.unmount();

  renderScreen(client, memberScreen());

  expect(screen.getByRole("status")).toBeInTheDocument();
  expect(await screen.findByText("이토마")).toBeInTheDocument();
  expect(replace).toHaveBeenCalledTimes(1);
});

it.each(["abc", "0", "1.5", "99999999999999999999"])(
  "id 형식이 올바르지 않으면(%s) 요청 없이 홈으로 replace한다",
  async (stampId) => {
    renderScreen(createClient(), memberScreen(stampId));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
    expect(requestedUrls).toEqual([]);
  },
);

it.each([
  ["서버 오류(500)", serverError],
  ["네트워크 오류", () => HttpResponse.error()],
  ["응답 검증 실패", () => HttpResponse.json({ id: STAMP_ID })],
])("%s면 실패 안내를 보여주고 다시 시도로 복구한다", async (_name, failure) => {
  respond(failure, ok);
  const pushState = vi.spyOn(window.history, "pushState");
  const user = userEvent.setup();
  renderScreen(createClient(), memberScreen());

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "보낸 편지를 불러오지 못했어요.",
  );
  expect(title()).not.toBeInTheDocument();
  expect(pushState).not.toHaveBeenCalled();
  expect(replace).not.toHaveBeenCalled();

  await user.click(retryButton());

  expect(await screen.findByText("이토마")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("서버 오류는 앱 기본 재시도를 거친 뒤에 실패 안내를 보여준다", async () => {
  respond(serverError);
  renderScreen(createRetryingClient(), memberScreen());

  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(requestedUrls).toHaveLength(4);
});

it("다시 시도하는 동안에는 실패 안내를 유지하고 다시 시도 버튼만 막는다", async () => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let calls = 0;
  server.use(
    http.get(apiUrl(STAMP_ENDPOINTS.detail(STAMP_ID)), async () => {
      calls += 1;
      if (calls === 1) {
        return serverError();
      }
      await gate;
      return ok();
    }),
  );
  const user = userEvent.setup();
  renderScreen(createClient(), memberScreen());
  await screen.findByRole("alert");

  await user.click(retryButton());

  await waitFor(() => expect(retryButton()).toBeDisabled());
  expect(screen.getByRole("alert")).toBeInTheDocument();
  expect(confirmButton()).toBeEnabled();

  release();
  expect(await screen.findByText("이토마")).toBeInTheDocument();
});

it("실패 안내의 확인은 확인함 표시를 남기지 않고 viewKey도 둔 채 홈으로 replace한다", async () => {
  respond(serverError);
  saveSentStampViewKey(STAMP_ID, "key-1");
  const back = vi.spyOn(window.history, "back");
  const user = userEvent.setup();
  renderScreen(createClient(), guestScreen());
  await screen.findByRole("alert");

  await user.click(confirmButton());

  expect(replace).toHaveBeenCalledWith(GUEST_HOME);
  expect(back).not.toHaveBeenCalled();
  expect(isSentStampConfirmed(STAMP_ID)).toBe(false);
  expect(readSentStampViewKey(STAMP_ID)).toBe("key-1");
});

it("창 포커스가 돌아와도 보고 있는 편지를 다시 조회하지 않는다", async () => {
  respond(ok, notFound);
  renderScreen(createClient(), memberScreen());
  await screen.findByText("이토마");

  await act(async () => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });

  expect(requestedUrls).toHaveLength(1);
  expect(title()).toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});

it("확인함 표시가 있는 편지를 다시 열면 캐시가 있어도 카드와 요청 없이 홈으로 replace한다", async () => {
  markSentStampConfirmed(STAMP_ID);
  renderScreen(seededClient(), memberScreen());

  expect(title()).not.toBeInTheDocument();
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(requestedUrls).toEqual([]);
});

it("서버 렌더 결과와 하이드레이션 첫 화면이 같고, 표시가 있으면 그 뒤에 요청 없이 홈으로 replace한다", async () => {
  const container = document.createElement("div");
  container.innerHTML = renderToString(
    withClient(createClient(), memberScreen()),
  );
  document.body.append(container);
  expect(container).toHaveTextContent("불러오는 중이에요.");
  markSentStampConfirmed(STAMP_ID);
  const onRecoverableError = vi.fn();

  render(withClient(createClient(), memberScreen()), {
    container,
    hydrate: true,
    onRecoverableError,
  });

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(requestedUrls).toEqual([]);
});

it("sessionStorage 접근이 모두 예외를 던져도 캐시의 카드를 보여주고 확인하면 홈으로 replace한다", async () => {
  const fail = () => {
    throw new Error("SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(fail);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(fail);
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation(fail);
  const user = userEvent.setup();
  renderScreen(seededClient("guest"), guestScreen());

  expect(title()).toBeInTheDocument();
  await user.click(confirmButton());

  await waitFor(() => expect(replace).toHaveBeenCalledWith(GUEST_HOME));
});

it("확인을 누르면 표시 항목을 빼고 확인함으로 남기고 viewKey를 지운 뒤 homePath로 replace한다", async () => {
  const user = userEvent.setup();
  const back = vi.spyOn(window.history, "back");
  saveSentStampViewKey(STAMP_ID, "key-1");
  renderScreen(seededClient("guest"), guestScreen());

  await user.click(confirmButton());

  expect(back).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(replace).toHaveBeenCalledWith(GUEST_HOME));
  expect(replace).toHaveBeenCalledTimes(1);
  expect(isSentStampConfirmed(STAMP_ID)).toBe(true);
  expect(readSentStampViewKey(STAMP_ID)).toBeNull();
});

it("확인한 뒤 이동이 끝나기 전에 다시 그려져도 카드를 유지한다", async () => {
  const user = userEvent.setup();
  const client = seededClient();
  const { rerender } = renderScreen(client, memberScreen());

  await user.click(confirmButton());
  await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
  rerender(withClient(client, memberScreen()));

  expect(isSentStampConfirmed(STAMP_ID)).toBe(true);
  expect(title()).toBeInTheDocument();
  expect(replace).toHaveBeenCalledTimes(1);
});

it("뒤로 이동이 끝나기 전에 확인을 다시 눌러도 history.back은 한 번만 호출한다", async () => {
  const user = userEvent.setup();
  const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
  renderScreen(seededClient("guest"), guestScreen());

  await user.click(confirmButton());
  await user.click(confirmButton());

  expect(back).toHaveBeenCalledTimes(1);
  expect(replace).not.toHaveBeenCalled();
  expect(isSentStampConfirmed(STAMP_ID)).toBe(false);
});

it("표시 항목이 없을 때 확인을 누르면 바로 확인함으로 남기고 homePath로 replace한다", async () => {
  const user = userEvent.setup();
  renderScreen(seededClient("guest"), guestScreen());
  // Next가 history.state를 새로 써서 표시가 사라진 경우
  window.history.replaceState(null, "", window.location.href);
  const back = vi.spyOn(window.history, "back");

  await user.click(confirmButton());

  expect(back).not.toHaveBeenCalled();
  expect(isSentStampConfirmed(STAMP_ID)).toBe(true);
  expect(replace).toHaveBeenCalledWith(GUEST_HOME);
});

it("뒤로가기를 하면 이전 화면 대신 확인함으로 남기고 viewKey를 지운 뒤 홈으로 replace한다", async () => {
  const pushState = vi.spyOn(window.history, "pushState");
  saveSentStampViewKey(STAMP_ID, "key-1");
  renderScreen(seededClient("guest"), guestScreen());

  expect(pushState).toHaveBeenCalledTimes(1);

  window.history.back();

  await waitFor(() => expect(replace).toHaveBeenCalledWith(GUEST_HOME));
  expect(isSentStampConfirmed(STAMP_ID)).toBe(true);
  expect(readSentStampViewKey(STAMP_ID)).toBeNull();
});

it("서버에서 불러온 편지도 뒤로가기를 하면 홈으로 replace한다", async () => {
  respond(ok);
  renderScreen(createClient(), memberScreen());
  await screen.findByText("이토마");

  window.history.back();

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(isSentStampConfirmed(STAMP_ID)).toBe(true);
});

it("표시 항목에 도착한 popstate(앞으로 가기 등)는 무시한다", () => {
  renderScreen(seededClient(), memberScreen());

  act(() => {
    window.dispatchEvent(new PopStateEvent("popstate"));
  });

  expect(replace).not.toHaveBeenCalled();
  expect(isSentStampConfirmed(STAMP_ID)).toBe(false);
});

it("이미 표시 항목 위에서 다시 그려지면(새로고침) history를 더 쌓지 않는다", () => {
  const client = seededClient();
  const first = renderScreen(client, memberScreen());
  first.unmount();
  const pushState = vi.spyOn(window.history, "pushState");

  renderScreen(client, memberScreen());

  expect(title()).toBeInTheDocument();
  expect(pushState).not.toHaveBeenCalled();
});

it("화면을 떠나면 뒤로가기 처리를 해제한다", () => {
  const { unmount } = renderScreen(seededClient(), memberScreen());
  unmount();
  window.history.replaceState(null, "", "/");

  window.dispatchEvent(new PopStateEvent("popstate"));

  expect(replace).not.toHaveBeenCalled();
  expect(isSentStampConfirmed(STAMP_ID)).toBe(false);
});

it("확인 뒤 숨겨졌던 화면이 다시 보이면 카드와 요청 없이 홈으로 replace한다", async () => {
  const user = userEvent.setup();
  const client = seededClient("guest");
  const inActivity = (mode: "visible" | "hidden") =>
    withClient(client, <Activity mode={mode}>{guestScreen()}</Activity>);
  const { rerender } = render(inActivity("visible"));

  await user.click(confirmButton());
  await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
  rerender(inActivity("hidden"));
  rerender(inActivity("visible"));

  expect(title()).not.toBeInTheDocument();
  await waitFor(() => expect(replace).toHaveBeenCalledTimes(2));
  expect(replace).toHaveBeenLastCalledWith(GUEST_HOME);
  expect(requestedUrls).toEqual([]);
});

it("확인하지 않고 숨겨졌던 화면이 다시 보이면 카드를 그대로 보여준다", () => {
  const client = seededClient();
  const inActivity = (mode: "visible" | "hidden") =>
    withClient(client, <Activity mode={mode}>{memberScreen()}</Activity>);
  const { rerender } = render(inActivity("visible"));

  rerender(inActivity("hidden"));
  rerender(inActivity("visible"));

  expect(title()).toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
  expect(requestedUrls).toEqual([]);
});
