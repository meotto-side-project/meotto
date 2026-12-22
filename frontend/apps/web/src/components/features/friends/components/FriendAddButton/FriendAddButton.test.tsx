import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { friendQueryKeys } from "@/lib/friends/constants/queryKeys";
import { FRIEND_ENDPOINTS } from "@/lib/friends/constants/url";
import { apiUrl } from "@/mocks/apiUrl";
import { resetFriendsMockState } from "@/mocks/handlers/friends";
import { server } from "@/mocks/server";

import { FRIEND_ERROR_NAMES } from "../../constants/errorNames";
import { FRIEND_MESSAGES } from "../../constants/messages";
import FriendAddButton from "./FriendAddButton";

const NOT_FRIEND_ID = 4;
const NICKNAME = "박멋토";

const renderButton = (
  props: Partial<Parameters<typeof FriendAddButton>[0]> = {},
  queryClient = new QueryClient(),
) =>
  render(
    <QueryClientProvider client={queryClient}>
      <FriendAddButton
        friendId={NOT_FRIEND_ID}
        nickname={NICKNAME}
        isFriend={false}
        {...props}
      />
    </QueryClientProvider>,
  );

const getAddButton = () =>
  screen.getByRole("button", { name: `${NICKNAME} 친구 추가` });

const getFriendButton = () =>
  screen.getByRole("button", { name: `${NICKNAME} 친구` });

const errorResponse = (name: string, status: number) =>
  HttpResponse.json({ name, message: name }, { status });

beforeEach(() => {
  resetFriendsMockState();
});

describe("추가 전", () => {
  it("친구 추가 버튼을 활성 상태로 보여준다", () => {
    renderButton();

    expect(getAddButton()).toBeEnabled();
    expect(getAddButton()).toHaveTextContent("친구 추가");
  });

  it("label을 바꿔 쓸 수 있다", () => {
    renderButton({ label: "친구 추가하기" });

    expect(
      screen.getByRole("button", { name: `${NICKNAME} 친구 추가하기` }),
    ).toHaveTextContent("친구 추가하기");
  });
});

describe("추가 성공 (F-51 AC: 추가 후 버튼이 `친구`로 바뀐다)", () => {
  it("friendId를 보내고 성공하면 버튼이 `친구`로 바뀌며 비활성화된다", async () => {
    let body: unknown;
    server.use(
      http.post(apiUrl(FRIEND_ENDPOINTS.add), async ({ request }) => {
        body = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    renderButton();

    await user.click(getAddButton());

    await waitFor(() => expect(getFriendButton()).toBeDisabled());
    expect(getFriendButton()).toHaveTextContent(/^친구$/);
    expect(body).toEqual({ friendId: NOT_FRIEND_ID });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("성공하면 친구 관련 쿼리를 무효화한다", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(friendQueryKeys.list(), []);
    queryClient.setQueryData(friendQueryKeys.search("박"), []);
    queryClient.setQueryData(friendQueryKeys.profile(NOT_FRIEND_ID), {});
    const user = userEvent.setup();
    renderButton({}, queryClient);

    await user.click(getAddButton());

    await waitFor(() => expect(getFriendButton()).toBeDisabled());
    for (const key of [
      friendQueryKeys.list(),
      friendQueryKeys.search("박"),
      friendQueryKeys.profile(NOT_FRIEND_ID),
    ]) {
      expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
    }
  });

  it("서버 데이터가 isFriend=true로 다시 반영돼도 `친구`로 보인다", async () => {
    const user = userEvent.setup();
    const { rerender } = renderButton();

    await user.click(getAddButton());
    await waitFor(() => expect(getFriendButton()).toBeDisabled());

    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <FriendAddButton
          friendId={NOT_FRIEND_ID}
          nickname={NICKNAME}
          isFriend
        />
      </QueryClientProvider>,
    );

    expect(getFriendButton()).toBeDisabled();
  });
});

describe("이미 친구", () => {
  it("처음부터 비활성 `친구`로 보이고 누르면 요청하지 않는다", async () => {
    let calls = 0;
    server.use(
      http.post(apiUrl(FRIEND_ENDPOINTS.add), () => {
        calls += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    renderButton({ isFriend: true });

    expect(getFriendButton()).toBeDisabled();
    expect(getFriendButton()).toHaveTextContent(/^친구$/);
    await user.click(getFriendButton());

    expect(calls).toBe(0);
  });
});

describe("이중 탭 방지", () => {
  it("처리 중에는 버튼이 비활성화돼 요청이 한 번만 간다", async () => {
    let respond: () => void = () => undefined;
    let calls = 0;
    server.use(
      http.post(apiUrl(FRIEND_ENDPOINTS.add), async () => {
        calls += 1;
        await new Promise<void>((resolve) => {
          respond = resolve;
        });
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    renderButton();

    await user.click(getAddButton());
    await waitFor(() => expect(getAddButton()).toBeDisabled());
    await user.click(getAddButton());
    await user.click(getAddButton());

    expect(calls).toBe(1);

    respond();
    await waitFor(() => expect(getFriendButton()).toBeDisabled());
    expect(calls).toBe(1);
  });
});

describe("실패", () => {
  const expectUnchanged = async (message: string) => {
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(message),
    );
    expect(getAddButton()).toBeEnabled();
    expect(getAddButton()).toHaveTextContent("친구 추가");
  };

  it.each([
    [FRIEND_ERROR_NAMES.cannotAddSelf, 400, FRIEND_MESSAGES.cannotAddSelf],
    [FRIEND_ERROR_NAMES.memberNotFound, 404, FRIEND_MESSAGES.memberNotFound],
    ["INTERNAL_SERVER_ERROR", 500, FRIEND_MESSAGES.serverError],
  ])(
    "%s(%i)면 추가 전 상태를 유지하고 안내한다",
    async (name, status, message) => {
      server.use(
        http.post(apiUrl(FRIEND_ENDPOINTS.add), () =>
          errorResponse(name, status),
        ),
      );
      const user = userEvent.setup();
      renderButton();

      await user.click(getAddButton());

      await expectUnchanged(message);
    },
  );

  it("네트워크 오류면 추가 전 상태를 유지하고 다시 누를 수 있다", async () => {
    let calls = 0;
    server.use(
      http.post(apiUrl(FRIEND_ENDPOINTS.add), () => {
        calls += 1;
        return HttpResponse.error();
      }),
    );
    const user = userEvent.setup();
    renderButton();

    await user.click(getAddButton());
    await expectUnchanged(FRIEND_MESSAGES.serverError);

    await user.click(getAddButton());
    await waitFor(() => expect(calls).toBe(2));
  });
});
