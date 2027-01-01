import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, test, vi } from "vitest";

import MyBoardPage from "@/app/(protected)/my/page";
import { homeQueryKeys } from "@/components/features/home/constants/queryKeys";
import { HOME_ENDPOINTS } from "@/components/features/home/constants/url";
import type { NewLetter } from "@/components/features/home/schemas/home";
import { SessionEndContext } from "@/lib/auth/sessionEndContext";
import { memberQueryKeys } from "@/lib/member/queryKeys";
import { apiUrl } from "@/mocks/apiUrl";
import { getMockMember, updateMockMember } from "@/mocks/data/memberState";
import { resetAccountMockState } from "@/mocks/handlers/account";
import { resetBoardMockState } from "@/mocks/handlers/board";
import { resetHomeMockState } from "@/mocks/handlers/home";
import { server } from "@/mocks/server";

const push = vi.fn<(path: string) => void>();

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  push.mockClear();
  resetBoardMockState();
  resetHomeMockState();
  resetAccountMockState();
  window.localStorage.clear();
});

const createClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

const renderPage = (client = createClient()) => {
  return render(
    <QueryClientProvider client={client}>
      <SessionEndContext value={() => undefined}>
        <MyBoardPage />
      </SessionEndContext>
    </QueryClientProvider>,
  );
};

test("내 칭찬판 페이지가 칭찬판 메인 화면과 탭바를 렌더링한다", async () => {
  renderPage();

  expect(screen.getByRole("main")).toBeInTheDocument();
  expect(
    screen.getByRole("navigation", { name: "하단 메뉴" }),
  ).toBeInTheDocument();
  const total = screen.getByRole("region", { name: "내 상자 속 전체 토마토" });
  expect(await within(total).findByText(/\d+개/)).toBeInTheDocument();
});

test("내 칭찬판 페이지가 주고 받은 토마토 친구 목록을 전부 보여준다", async () => {
  renderPage();

  const list = await screen.findByRole("list", {
    name: "친구별 주고 받은 토마토",
  });
  expect(within(list).getAllByRole("listitem")).toHaveLength(30);
});

test("내 칭찬판 페이지가 많이 받은 칭찬 키워드를 보여준다", async () => {
  renderPage();

  const section = await screen.findByRole("region", {
    name: "많이 받은 칭찬",
  });
  expect(await within(section).findAllByRole("listitem")).not.toHaveLength(0);
});

test("배지 전체보기를 누르면 배지 컬렉션 화면으로 이동한다", async () => {
  const user = userEvent.setup();
  renderPage();

  await user.click(await screen.findByRole("button", { name: "전체보기" }));

  expect(push).toHaveBeenCalledWith("/my/badges");
});

test("탭바에서 홈과 친구를 누르면 각 화면으로 이동한다", async () => {
  const user = userEvent.setup();
  renderPage();

  await user.click(screen.getByRole("button", { name: "Home" }));
  await user.click(screen.getByRole("button", { name: "Friend" }));

  expect(push).toHaveBeenNthCalledWith(1, "/");
  expect(push).toHaveBeenNthCalledWith(2, "/friends");
});

test("계정 관리 버튼을 누르면 계정관리 시트가 열리고 닫을 수 있다", async () => {
  const user = userEvent.setup();
  renderPage();

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "계정 관리" }));

  const sheet = await screen.findByRole("dialog", { name: "계정관리" });
  expect(sheet).toBeInTheDocument();

  await user.keyboard("{Escape}");

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

const BANNER_MESSAGE = "띵동! 토마토님에게 새 토마토가 도착했어요";

const waitForBannerQueries = (
  client: QueryClient,
  newLettersStatus: "success" | "error",
) =>
  waitFor(() => {
    expect(client.getQueryState(memberQueryKeys.me())?.status).toBe("success");
    expect(client.getQueryState(homeQueryKeys.newLetters())).toMatchObject({
      status: newLettersStatus,
      fetchStatus: "idle",
    });
  });

test("안 읽은 토마토가 있으면 상단에 내 닉네임이 든 새 토마토 배너를 보여준다", async () => {
  renderPage();

  const slot = screen.getByTestId("board-notice-slot");
  expect(await within(slot).findByText(BANNER_MESSAGE)).toBeInTheDocument();
});

test("새 토마토 배너를 닫으면 사라지고 다시 들어와도 보이지 않는다", async () => {
  const user = userEvent.setup();
  const { unmount } = renderPage();
  const slot = screen.getByTestId("board-notice-slot");

  await user.click(await within(slot).findByRole("button", { name: "닫기" }));

  expect(screen.queryByText(BANNER_MESSAGE)).not.toBeInTheDocument();
  unmount();

  const client = createClient();
  renderPage(client);
  await waitForBannerQueries(client, "success");

  expect(screen.queryByText(BANNER_MESSAGE)).not.toBeInTheDocument();
});

test("안 읽은 토마토가 없으면 새 토마토 배너를 보여주지 않는다", async () => {
  server.use(
    http.get(apiUrl(HOME_ENDPOINTS.newLetters), () => HttpResponse.json([])),
  );
  const client = createClient();
  renderPage(client);

  await waitForBannerQueries(client, "success");

  expect(screen.queryByText(BANNER_MESSAGE)).not.toBeInTheDocument();
});

test("다 읽고 돌아오면 캐시에 남은 옛 목록으로 새 토마토 배너를 보여주지 않는다", async () => {
  let respond = () => {};
  const responseReady = new Promise<void>((resolve) => {
    respond = resolve;
  });
  server.use(
    http.get(apiUrl(HOME_ENDPOINTS.newLetters), async () => {
      await responseReady;
      return HttpResponse.json([]);
    }),
  );
  const staleLetters: NewLetter[] = [
    {
      id: 1,
      senderId: null,
      displayName: null,
      keywords: [],
      message: null,
      createdAt: "2026-09-20T10:30:00",
    },
  ];
  const client = createClient();
  client.setQueryData(homeQueryKeys.newLetters(), staleLetters);
  client.setQueryData(memberQueryKeys.me(), getMockMember());
  renderPage(client);

  expect(screen.queryByText(BANNER_MESSAGE)).not.toBeInTheDocument();

  respond();
  await waitForBannerQueries(client, "success");

  expect(screen.queryByText(BANNER_MESSAGE)).not.toBeInTheDocument();
});

test("안 읽은 토마토 조회에 실패하면 새 토마토 배너 없이 칭찬판을 보여준다", async () => {
  server.use(
    http.get(apiUrl(HOME_ENDPOINTS.newLetters), () =>
      HttpResponse.json(
        { name: "INTERNAL_SERVER_ERROR", message: "x" },
        { status: 500 },
      ),
    ),
  );
  const client = createClient();
  renderPage(client);

  await waitForBannerQueries(client, "error");

  const total = screen.getByRole("region", { name: "내 상자 속 전체 토마토" });
  expect(await within(total).findByText(/\d+개/)).toBeInTheDocument();
  expect(screen.queryByText(BANNER_MESSAGE)).not.toBeInTheDocument();
});

test("칭찬 알림이 꺼져 있어도 새 토마토 배너를 보여준다", async () => {
  updateMockMember({ notificationEnabled: false });
  const client = createClient();
  renderPage(client);

  expect(await screen.findByText(BANNER_MESSAGE)).toBeInTheDocument();
  expect(client.getQueryData(memberQueryKeys.me())).toMatchObject({
    notificationEnabled: false,
  });
});
