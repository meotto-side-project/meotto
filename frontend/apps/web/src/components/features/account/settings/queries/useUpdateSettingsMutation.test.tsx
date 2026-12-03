import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { beforeEach, expect, test } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { resetAccountMockState } from "@/mocks/handlers/account";
import { server } from "@/mocks/server";

import { accountQueryKeys } from "../../constants/queryKeys";
import { ACCOUNT_ENDPOINTS } from "../../constants/url";
import type { MemberResponse } from "../../schemas/account";
import { useUpdateSettingsMutation } from "./useUpdateSettingsMutation";

const baseMember: MemberResponse = {
  id: 1,
  nickname: "멋토",
  handle: "meotto",
  profileImageUrl: null,
  notificationEnabled: null,
  boardPublic: null,
  sentPraiseVisibility: "ALL",
  profileCompleted: true,
};

const createDeferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

// 조회 옵저버가 없는 캐시라 onSettled의 무효화가 재조회하지 않는다. 롤백 결과만 볼 수 있다.
const setup = (member: MemberResponse = baseMember) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  client.setQueryData(accountQueryKeys.me(), member);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const getMe = () =>
    client.getQueryData<MemberResponse>(accountQueryKeys.me());

  return { client, wrapper, getMe };
};

const serverError = () =>
  HttpResponse.json(
    { name: "INTERNAL_SERVER_ERROR", message: "x" },
    { status: 500 },
  );

beforeEach(() => {
  resetAccountMockState();
});

test("응답 전에 캐시를 바꾸고, 바꾼 필드 하나만 PATCH로 보낸다", async () => {
  const bodies: unknown[] = [];
  const gate = createDeferred();
  server.use(
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.settings), async ({ request }) => {
      bodies.push(await request.json());
      await gate.promise;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const { wrapper, getMe } = setup();
  const { result } = renderHook(() => useUpdateSettingsMutation(), {
    wrapper,
  });

  act(() => {
    result.current.mutate({ field: "notificationEnabled", value: false });
  });

  await waitFor(() => expect(getMe()?.notificationEnabled).toBe(false));
  expect(getMe()?.boardPublic).toBeNull();
  await waitFor(() => expect(bodies).toHaveLength(1));
  expect(bodies[0]).toEqual({ notificationEnabled: false });
  expect(result.current.isPending).toBe(true);

  gate.resolve();
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(getMe()?.notificationEnabled).toBe(false);
});

test("저장에 실패하면 서버 값이 null이었던 필드를 null로 되돌린다", async () => {
  server.use(http.patch(apiUrl(ACCOUNT_ENDPOINTS.settings), serverError));
  const { wrapper, getMe } = setup();
  const { result } = renderHook(() => useUpdateSettingsMutation(), {
    wrapper,
  });

  act(() => {
    result.current.mutate({ field: "boardPublic", value: false });
  });

  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(getMe()?.boardPublic).toBeNull();
});

test("한 설정이 실패해도 진행 중인 다른 설정의 값은 되돌리지 않는다", async () => {
  const boardGate = createDeferred();
  server.use(
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.settings), async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      if ("notificationEnabled" in body) return serverError();
      await boardGate.promise;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const { wrapper, getMe } = setup({
    ...baseMember,
    notificationEnabled: true,
    boardPublic: true,
  });
  const { result } = renderHook(
    () => ({
      notification: useUpdateSettingsMutation(),
      board: useUpdateSettingsMutation(),
    }),
    { wrapper },
  );

  act(() => {
    result.current.board.mutate({ field: "boardPublic", value: false });
  });
  await waitFor(() => expect(getMe()?.boardPublic).toBe(false));
  act(() => {
    result.current.notification.mutate({
      field: "notificationEnabled",
      value: false,
    });
  });

  await waitFor(() => expect(result.current.notification.isError).toBe(true));
  expect(getMe()?.notificationEnabled).toBe(true);
  expect(getMe()?.boardPublic).toBe(false);

  boardGate.resolve();
  await waitFor(() => expect(result.current.board.isSuccess).toBe(true));
});
