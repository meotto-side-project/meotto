import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { resetHomeMockState } from "@/mocks/handlers/home";
import { server } from "@/mocks/server";

import { homeQueryKeys } from "../../constants/queryKeys";
import { HOME_ENDPOINTS } from "../../constants/url";
import { type NewLetter } from "../../schemas/home";
import NewLettersScreen from "./NewLettersScreen";

const push = vi.fn<(path: string) => void>();
const replace = vi.fn<(path: string) => void>();
const back = vi.fn<() => void>();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace, back }),
}));

const CARD_WIDTH = 100;
const scrollIntoView = vi.fn<() => void>();

const letters: NewLetter[] = [
  {
    id: 11,
    senderId: 3,
    displayName: "이토마",
    keywords: ["재미있어요", "다정해요"],
    message: "첫 번째 편지",
    createdAt: "2026-09-20T10:30:00",
  },
  {
    id: 12,
    senderId: null,
    displayName: null,
    keywords: [],
    message: "비회원 편지",
    createdAt: "2026-09-21T09:00:00",
  },
  {
    id: 13,
    senderId: 2,
    displayName: "박토마",
    keywords: ["응원해요"],
    message: "세 번째 편지",
    createdAt: "2026-09-22T18:45:00",
  },
];

const useLetters = (list: NewLetter[]) =>
  server.use(
    http.get(apiUrl(HOME_ENDPOINTS.newLetters), () => HttpResponse.json(list)),
  );

const renderScreen = (
  client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  }),
) =>
  render(
    <QueryClientProvider client={client}>
      <NewLettersScreen />
    </QueryClientProvider>,
  );

beforeEach(() => {
  push.mockClear();
  replace.mockClear();
  back.mockClear();
  scrollIntoView.mockClear();
  resetHomeMockState();
  useLetters(letters);
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
    configurable: true,
    get: () => CARD_WIDTH,
  });
  Object.defineProperty(HTMLElement.prototype, "offsetLeft", {
    configurable: true,
    get() {
      const item = this as HTMLElement;
      const siblings = Array.from(item.parentElement?.children ?? []);
      return siblings.indexOf(item) * CARD_WIDTH;
    },
  });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get: () => CARD_WIDTH,
  });
  HTMLElement.prototype.scrollIntoView = scrollIntoView;
});

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "offsetWidth");
  Reflect.deleteProperty(HTMLElement.prototype, "offsetLeft");
  Reflect.deleteProperty(HTMLElement.prototype, "clientWidth");
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
});

const swipeTo = (index: number) =>
  fireEvent.scroll(screen.getByRole("list", { name: "새 편지" }), {
    target: { scrollLeft: index * CARD_WIDTH },
  });

it("카드에 날짜, From 이름, 키워드 칩, 메시지를 보여준다", async () => {
  renderScreen();

  expect(await screen.findByText("2026. 09. 20")).toBeInTheDocument();
  expect(screen.getAllByText("From")).toHaveLength(3);
  expect(screen.getByRole("button", { name: /이토마/ })).toBeInTheDocument();
  expect(screen.getByText("재미있어요")).toBeInTheDocument();
  expect(screen.getByText("다정해요")).toBeInTheDocument();
  expect(screen.getByText("첫 번째 편지")).toBeInTheDocument();
});

it("displayName이 null이면 From 익명의 토마토로 보이고 탭할 수 없다", async () => {
  useLetters([letters[1]!]);
  renderScreen();

  expect(await screen.findByText("비회원 편지")).toBeInTheDocument();
  expect(screen.getByText("From")).toBeInTheDocument();
  expect(screen.getByText("익명의 토마토")).toBeInTheDocument();
  expect(screen.queryByText("누군가")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: /익명의 토마토/ }),
  ).not.toBeInTheDocument();
});

it("이름을 탭하면 senderId의 칭찬판으로 이동한다", async () => {
  const user = userEvent.setup();
  renderScreen();

  await user.click(await screen.findByRole("button", { name: /이토마/ }));

  expect(push).toHaveBeenCalledWith("/friends/3");
});

it("senderId가 null이면 이름이 있어도 탭할 수 없다", async () => {
  useLetters([{ ...letters[1]!, displayName: "이름만" }]);
  renderScreen();

  expect(await screen.findByText("이름만")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: /이름만/ }),
  ).not.toBeInTheDocument();
});

it("편지 수만큼 도트를 보이고 현재 위치를 알린다", async () => {
  renderScreen();

  expect(
    await screen.findByRole("img", { name: "3장 중 1번째 편지" }),
  ).toBeInTheDocument();
  expect(document.querySelectorAll("[data-current]")).toHaveLength(3);
  expect(document.querySelector('[data-current="true"]')).toBe(
    document.querySelectorAll("[data-current]")[0],
  );
});

it("스와이프로 다음 편지로 넘어가면 도트 위치가 바뀐다", async () => {
  renderScreen();
  await screen.findByText("첫 번째 편지");

  swipeTo(2);

  expect(
    await screen.findByRole("img", { name: "3장 중 3번째 편지" }),
  ).toBeInTheDocument();
  expect(document.querySelectorAll("[data-current]")[2]).toHaveAttribute(
    "data-current",
    "true",
  );
});

const captureReadRequests = () => {
  const bodies: unknown[] = [];
  server.use(
    http.post(apiUrl(HOME_ENDPOINTS.readNewLetters), async ({ request }) => {
      bodies.push(await request.json());
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return bodies;
};

it("다음 편지가 있으면 확인이 보던 편지만 읽음 처리하고 다음 카드로 넘긴다", async () => {
  const user = userEvent.setup();
  const bodies = captureReadRequests();
  renderScreen();
  await screen.findByText("첫 번째 편지");

  await user.click(screen.getByRole("button", { name: "확인" }));

  await waitFor(() => expect(scrollIntoView).toHaveBeenCalledOnce());
  expect(scrollIntoView.mock.contexts[0]).toBe(
    screen.getByRole("list", { name: "새 편지" }).children[1],
  );
  expect(bodies).toEqual([{ ids: [11] }]);
  expect(replace).not.toHaveBeenCalled();
});

const respondAfterRead = (afterRead: NewLetter[]) => {
  let read = false;
  server.use(
    http.get(apiUrl(HOME_ENDPOINTS.newLetters), () =>
      HttpResponse.json(read ? afterRead : letters),
    ),
    http.post(apiUrl(HOME_ENDPOINTS.readNewLetters), () => {
      read = true;
      return new HttpResponse(null, { status: 204 });
    }),
  );
};

it("읽음 처리 뒤 목록이 줄어들어 다시 조회돼도 카드는 그대로 남는다", async () => {
  const user = userEvent.setup();
  respondAfterRead([letters[2]!]);
  renderScreen();
  await screen.findByText("첫 번째 편지");

  await user.click(screen.getByRole("button", { name: "확인" }));
  await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 50));

  expect(screen.getByText("첫 번째 편지")).toBeInTheDocument();
  expect(screen.getByText("비회원 편지")).toBeInTheDocument();
  expect(
    screen.getByRole("img", { name: "3장 중 1번째 편지" }),
  ).toBeInTheDocument();
});

it("읽음 처리 뒤 다시 조회한 목록이 비어도 캐러셀을 유지하고 다음 카드로 넘긴다", async () => {
  const user = userEvent.setup();
  respondAfterRead([]);
  renderScreen();
  await screen.findByText("첫 번째 편지");

  await user.click(screen.getByRole("button", { name: "확인" }));
  await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 50));

  expect(screen.getByText("첫 번째 편지")).toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});

it("처음부터 새 편지가 없으면 홈으로 이동한다", async () => {
  useLetters([]);
  renderScreen();

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
});

it("확인 요청 중에 다른 카드로 넘기면 스크롤 위치를 바꾸지 않는다", async () => {
  const user = userEvent.setup();
  server.use(
    http.post(apiUrl(HOME_ENDPOINTS.readNewLetters), async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      return new HttpResponse(null, { status: 204 });
    }),
  );
  renderScreen();
  await screen.findByText("첫 번째 편지");

  await user.click(screen.getByRole("button", { name: "확인" }));
  swipeTo(2);
  await screen.findByRole("img", { name: "3장 중 3번째 편지" });
  await new Promise((resolve) => setTimeout(resolve, 200));

  expect(scrollIntoView).not.toHaveBeenCalled();
  expect(replace).not.toHaveBeenCalled();
});

it("캐시에 남은 목록 대신 이번에 새로 받은 목록으로 시작한다", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(homeQueryKeys.newLetters(), [letters[0]!]);
  renderScreen(client);

  expect(
    await screen.findByRole("img", { name: "3장 중 1번째 편지" }),
  ).toBeInTheDocument();
  expect(screen.getByText("세 번째 편지")).toBeInTheDocument();
});

it("스와이프로 본 편지도 확인할 때 함께 읽음 처리한다", async () => {
  const user = userEvent.setup();
  const bodies = captureReadRequests();
  renderScreen();
  await screen.findByText("첫 번째 편지");
  swipeTo(1);
  swipeTo(2);
  await screen.findByRole("img", { name: "3장 중 3번째 편지" });

  await user.click(screen.getByRole("button", { name: "확인" }));

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(bodies).toEqual([{ ids: [11, 12, 13] }]);
});

it("건너뛰어 한 번도 보지 않은 편지는 읽음 처리하지 않는다", async () => {
  const user = userEvent.setup();
  const bodies = captureReadRequests();
  renderScreen();
  await screen.findByText("첫 번째 편지");
  swipeTo(2);
  await screen.findByRole("img", { name: "3장 중 3번째 편지" });

  await user.click(screen.getByRole("button", { name: "확인" }));

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(bodies).toEqual([{ ids: [11, 13] }]);
});

it("이미 읽음 처리한 편지는 다음 확인에서 다시 보내지 않는다", async () => {
  const user = userEvent.setup();
  const bodies = captureReadRequests();
  renderScreen();
  await screen.findByText("첫 번째 편지");

  await user.click(screen.getByRole("button", { name: "확인" }));
  await waitFor(() => expect(bodies).toHaveLength(1));
  swipeTo(1);
  await screen.findByRole("img", { name: "3장 중 2번째 편지" });
  await user.click(screen.getByRole("button", { name: "확인" }));

  await waitFor(() => expect(bodies).toHaveLength(2));
  expect(bodies).toEqual([{ ids: [11] }, { ids: [12] }]);
});

it("마지막 편지에서 확인하면 읽음 처리하고 홈으로 이동한다", async () => {
  const user = userEvent.setup();
  const bodies = captureReadRequests();
  renderScreen();
  await screen.findByText("첫 번째 편지");
  swipeTo(1);
  swipeTo(2);
  await screen.findByRole("img", { name: "3장 중 3번째 편지" });

  await user.click(screen.getByRole("button", { name: "확인" }));

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(bodies).toEqual([{ ids: [11, 12, 13] }]);
  expect(scrollIntoView).not.toHaveBeenCalled();
});

it("편지가 한 장이면 확인이 바로 홈으로 이동한다", async () => {
  const user = userEvent.setup();
  const bodies = captureReadRequests();
  useLetters([letters[0]!]);
  renderScreen();
  await screen.findByText("첫 번째 편지");

  await user.click(screen.getByRole("button", { name: "확인" }));

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(bodies).toEqual([{ ids: [11] }]);
});

it("읽음 처리에 실패하면 넘어가지 않고 안내한다", async () => {
  const user = userEvent.setup();
  server.use(
    http.post(apiUrl(HOME_ENDPOINTS.readNewLetters), () =>
      HttpResponse.json({ name: "X", message: "x" }, { status: 500 }),
    ),
  );
  renderScreen();
  await screen.findByText("첫 번째 편지");

  await user.click(screen.getByRole("button", { name: "확인" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("읽음 처리에");
  expect(replace).not.toHaveBeenCalled();
  expect(scrollIntoView).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "확인" })).toBeEnabled();
});

it("뒤로가기는 읽음 처리 없이 나간다", async () => {
  const user = userEvent.setup();
  let readCalls = 0;
  server.use(
    http.post(apiUrl(HOME_ENDPOINTS.readNewLetters), () => {
      readCalls += 1;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  renderScreen();
  await screen.findByText("첫 번째 편지");

  await user.click(screen.getByRole("button", { name: "뒤로가기" }));

  expect(back).toHaveBeenCalledOnce();
  expect(readCalls).toBe(0);
});

it("편지가 없으면 홈으로 돌려보낸다", async () => {
  useLetters([]);
  renderScreen();

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
});

it("조회에 실패하면 안내와 다시 시도 버튼을 보인다", async () => {
  server.use(
    http.get(apiUrl(HOME_ENDPOINTS.newLetters), () =>
      HttpResponse.json({ name: "X", message: "x" }, { status: 500 }),
    ),
  );
  renderScreen();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "편지를 불러오지 못했어요.",
  );
  expect(screen.getByRole("button", { name: "다시 시도" })).toBeInTheDocument();
});
