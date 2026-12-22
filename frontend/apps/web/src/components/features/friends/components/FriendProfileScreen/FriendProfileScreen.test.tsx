import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, it, vi } from "vitest";

import { friendQueryKeys } from "@/lib/friends/constants/queryKeys";
import { FRIEND_ENDPOINTS } from "@/lib/friends/constants/url";
import { apiUrl } from "@/mocks/apiUrl";
import { resetFriendsMockState } from "@/mocks/handlers/friends";
import { server } from "@/mocks/server";

import { FRIEND_MESSAGES } from "../../constants/messages";
import { FRIEND_ROUTES } from "../../constants/routes";
import FriendsList from "../FriendsList/FriendsList";
import FriendProfileScreen from "./FriendProfileScreen";

const back = vi.fn<() => void>();
const push = vi.fn<(href: string) => void>();
vi.mock("next/navigation", () => ({ useRouter: () => ({ back, push }) }));

const FRIEND_ID = 2;
const NOT_FRIEND_ID = 4;

const renderScreen = (
  memberId: number,
  props: Partial<Parameters<typeof FriendProfileScreen>[0]> = {},
) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <FriendProfileScreen memberId={memberId} {...props} />
    </QueryClientProvider>,
  );

beforeEach(() => {
  back.mockClear();
  push.mockClear();
  resetFriendsMockState();
});

it("친구가 아니면 친구 추가하기 버튼만 보인다 (F-53)", async () => {
  renderScreen(NOT_FRIEND_ID);

  expect(
    await screen.findByRole("button", { name: "박멋토 친구 추가하기" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "토마토 보내기" }),
  ).not.toBeInTheDocument();
});

it("친구면 토마토 보내기 버튼만 보이고 탭하면 도장 보내기 메시지 작성으로 이동한다 (F-54)", async () => {
  const user = userEvent.setup();
  renderScreen(FRIEND_ID);

  await user.click(
    await screen.findByRole("button", { name: "토마토 보내기" }),
  );

  expect(push).toHaveBeenCalledOnce();
  expect(push).toHaveBeenCalledWith("/send-stamp/message?friendId=2");
  expect(
    screen.queryByRole("button", { name: /친구 추가/ }),
  ).not.toBeInTheDocument();
  expect(screen.queryByText(/나와 주고 받은/)).not.toBeInTheDocument();
});

it("캐시에 친구가 아니라고 남아 있어도 최신 응답이 올 때까지 기다렸다가 친구 상태를 반영한다", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(friendQueryKeys.profile(FRIEND_ID), {
    id: FRIEND_ID,
    nickname: "김지운",
    handle: "jiwoon",
    profileImageUrl: null,
    isFriend: false,
  });
  render(
    <QueryClientProvider client={client}>
      <FriendProfileScreen memberId={FRIEND_ID} />
    </QueryClientProvider>,
  );

  expect(
    screen.queryByRole("button", { name: /친구 추가/ }),
  ).not.toBeInTheDocument();
  expect(
    await screen.findByRole("button", { name: "토마토 보내기" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: /친구 추가/ }),
  ).not.toBeInTheDocument();
});

it("이름, @아이디, 사진을 보여준다", async () => {
  renderScreen(FRIEND_ID);

  expect(
    await screen.findByRole("heading", { name: "김지운" }),
  ).toBeInTheDocument();
  expect(screen.getByText("@jiwoon")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "김지운 프로필" })).toHaveAttribute(
    "src",
    "https://images.meotto.test/profile/2.jpg",
  );
});

it("@아이디가 없으면 해당 줄을 그리지 않는다", async () => {
  server.use(
    http.get(apiUrl(FRIEND_ENDPOINTS.profile(FRIEND_ID)), () =>
      HttpResponse.json({
        id: FRIEND_ID,
        nickname: "김지운",
        handle: null,
        profileImageUrl: null,
        isFriend: true,
      }),
    ),
  );
  renderScreen(FRIEND_ID);

  await screen.findByRole("heading", { name: "김지운" });
  expect(screen.queryByText(/^@/)).not.toBeInTheDocument();
});

it("없는 회원이면 안내 문구만 보인다 (404)", async () => {
  renderScreen(999);

  expect(await screen.findByRole("alert")).toHaveTextContent(
    FRIEND_MESSAGES.memberNotFound,
  );
  expect(
    screen.queryByRole("button", { name: "다시 시도" }),
  ).not.toBeInTheDocument();
});

it("조회에 실패하면 안내와 다시 시도 버튼을 보여주고 누르면 다시 조회한다", async () => {
  const user = userEvent.setup();
  server.use(
    http.get(
      apiUrl(FRIEND_ENDPOINTS.profile(FRIEND_ID)),
      () => new HttpResponse(null, { status: 500 }),
      { once: true },
    ),
  );
  renderScreen(FRIEND_ID);

  expect(await screen.findByRole("alert")).toHaveTextContent(
    FRIEND_MESSAGES.serverError,
  );
  await user.click(screen.getByRole("button", { name: "다시 시도" }));

  expect(
    await screen.findByRole("heading", { name: "김지운" }),
  ).toBeInTheDocument();
});

it("친구 추가하기를 누르면 버튼이 친구로 바뀐다", async () => {
  const user = userEvent.setup();
  renderScreen(NOT_FRIEND_ID);

  await user.click(
    await screen.findByRole("button", { name: "박멋토 친구 추가하기" }),
  );

  const added = await screen.findByRole("button", { name: "박멋토 친구" });
  expect(added).toBeDisabled();
  expect(added).toHaveTextContent("친구");
});

it("뒤로가기를 누르면 이전 화면으로 돌아간다", async () => {
  const user = userEvent.setup();
  renderScreen(FRIEND_ID);

  await user.click(screen.getByRole("button", { name: "뒤로가기" }));

  expect(back).toHaveBeenCalledOnce();
});

it("친구 목록 항목은 이 화면의 경로로 연결된다", () => {
  render(
    <FriendsList
      friends={[
        {
          id: 3,
          nickname: "이토마",
          handle: "tomato_lee",
          profileImageUrl: null,
        },
      ]}
    />,
  );

  expect(screen.getByRole("link")).toHaveAttribute(
    "href",
    FRIEND_ROUTES.profile(3),
  );
});
