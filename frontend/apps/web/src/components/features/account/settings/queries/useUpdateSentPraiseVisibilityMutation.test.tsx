import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { beforeEach, expect, test } from "vitest";

import { memberQueryKeys } from "@/lib/member/queryKeys";
import type { MemberResponse } from "@/lib/member/schemas";
import { MEMBER_ENDPOINTS } from "@/lib/member/url";
import { useMeQuery } from "@/lib/member/useMeQuery";
import { apiUrl } from "@/mocks/apiUrl";
import { resetAccountMockState } from "@/mocks/handlers/account";
import { server } from "@/mocks/server";

import { ACCOUNT_ERROR_NAMES } from "../../constants/errorNames";
import { ACCOUNT_ENDPOINTS } from "../../constants/url";
import { useUpdateSentPraiseVisibilityMutation } from "./useUpdateSentPraiseVisibilityMutation";
import { useUpdateSettingsMutation } from "./useUpdateSettingsMutation";

const baseMember: MemberResponse = {
  id: 1,
  nickname: "멋토",
  handle: "meotto",
  profileImageUrl: null,
  notificationEnabled: true,
  boardPublic: true,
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

const createClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

const setup = (client = createClient()) => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const getMe = () => client.getQueryData<MemberResponse>(memberQueryKeys.me());

  return { client, wrapper, getMe };
};

const invalidVisibility = () =>
  HttpResponse.json(
    { name: ACCOUNT_ERROR_NAMES.invalidVisibility, message: "x" },
    { status: 400 },
  );

beforeEach(() => {
  resetAccountMockState();
});

test("응답 전에 캐시의 sentPraiseVisibility를 바꾸고 { visibility }를 PATCH로 보낸다", async () => {
  const bodies: unknown[] = [];
  const gate = createDeferred();
  server.use(
    http.patch(
      apiUrl(ACCOUNT_ENDPOINTS.sentPraiseVisibility),
      async ({ request }) => {
        bodies.push(await request.json());
        await gate.promise;
        return new HttpResponse(null, { status: 204 });
      },
    ),
  );
  const { client, wrapper, getMe } = setup();
  client.setQueryData(memberQueryKeys.me(), baseMember);
  const { result } = renderHook(() => useUpdateSentPraiseVisibilityMutation(), {
    wrapper,
  });

  act(() => {
    result.current.mutate("NAME_ONLY");
  });

  await waitFor(() => expect(getMe()?.sentPraiseVisibility).toBe("NAME_ONLY"));
  await waitFor(() => expect(bodies).toEqual([{ visibility: "NAME_ONLY" }]));
  expect(result.current.isPending).toBe(true);

  gate.resolve();
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(getMe()?.sentPraiseVisibility).toBe("NAME_ONLY");
});

test("INVALID_VISIBILITY로 실패하면 이전 값으로 되돌린다", async () => {
  server.use(
    http.patch(
      apiUrl(ACCOUNT_ENDPOINTS.sentPraiseVisibility),
      invalidVisibility,
    ),
  );
  const { client, wrapper, getMe } = setup();
  client.setQueryData(memberQueryKeys.me(), {
    ...baseMember,
    sentPraiseVisibility: "NAME_ONLY",
  });
  const { result } = renderHook(() => useUpdateSentPraiseVisibilityMutation(), {
    wrapper,
  });

  act(() => {
    result.current.mutate("PRIVATE");
  });

  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(getMe()?.sentPraiseVisibility).toBe("NAME_ONLY");
});

test("세그먼트 저장이 실패해도 진행 중인 토글의 낙관적 값은 되돌리지 않는다", async () => {
  const toggleGate = createDeferred();
  server.use(
    http.patch(
      apiUrl(ACCOUNT_ENDPOINTS.sentPraiseVisibility),
      invalidVisibility,
    ),
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.settings), async () => {
      await toggleGate.promise;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const { client, wrapper, getMe } = setup();
  client.setQueryData(memberQueryKeys.me(), baseMember);
  const { result } = renderHook(
    () => ({
      toggle: useUpdateSettingsMutation(),
      visibility: useUpdateSentPraiseVisibilityMutation(),
    }),
    { wrapper },
  );

  act(() => {
    result.current.toggle.mutate({ field: "boardPublic", value: false });
  });
  await waitFor(() => expect(getMe()?.boardPublic).toBe(false));
  act(() => {
    result.current.visibility.mutate("PRIVATE");
  });

  await waitFor(() => expect(result.current.visibility.isError).toBe(true));
  expect(getMe()?.sentPraiseVisibility).toBe("ALL");
  expect(getMe()?.boardPublic).toBe(false);

  toggleGate.resolve();
  await waitFor(() => expect(result.current.toggle.isSuccess).toBe(true));
});

test("토글 저장이 실패해도 진행 중인 세그먼트의 낙관적 값은 되돌리지 않는다", async () => {
  const visibilityGate = createDeferred();
  server.use(
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.settings), () =>
      HttpResponse.json(
        { name: "INTERNAL_SERVER_ERROR", message: "x" },
        { status: 500 },
      ),
    ),
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.sentPraiseVisibility), async () => {
      await visibilityGate.promise;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const { client, wrapper, getMe } = setup();
  client.setQueryData(memberQueryKeys.me(), baseMember);
  const { result } = renderHook(
    () => ({
      toggle: useUpdateSettingsMutation(),
      visibility: useUpdateSentPraiseVisibilityMutation(),
    }),
    { wrapper },
  );

  act(() => {
    result.current.visibility.mutate("NAME_ONLY");
  });
  await waitFor(() => expect(getMe()?.sentPraiseVisibility).toBe("NAME_ONLY"));
  act(() => {
    result.current.toggle.mutate({
      field: "notificationEnabled",
      value: false,
    });
  });

  await waitFor(() => expect(result.current.toggle.isError).toBe(true));
  expect(getMe()?.notificationEnabled).toBe(true);
  expect(getMe()?.sentPraiseVisibility).toBe("NAME_ONLY");

  visibilityGate.resolve();
  await waitFor(() => expect(result.current.visibility.isSuccess).toBe(true));
});

test("토글이 먼저 끝나도 세그먼트 요청이 남아 있으면 재조회로 세그먼트 값을 덮지 않는다", async () => {
  let serverState: MemberResponse = { ...baseMember };
  let meRequests = 0;
  const visibilityGate = createDeferred();
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () => {
      meRequests += 1;
      return HttpResponse.json(serverState);
    }),
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.settings), async ({ request }) => {
      serverState = { ...serverState, ...((await request.json()) as object) };
      return new HttpResponse(null, { status: 204 });
    }),
    http.patch(
      apiUrl(ACCOUNT_ENDPOINTS.sentPraiseVisibility),
      async ({ request }) => {
        const { visibility } = (await request.json()) as {
          visibility: MemberResponse["sentPraiseVisibility"];
        };
        await visibilityGate.promise;
        serverState = { ...serverState, sentPraiseVisibility: visibility };
        return new HttpResponse(null, { status: 204 });
      },
    ),
  );
  const { wrapper, getMe } = setup();
  const { result } = renderHook(
    () => ({
      me: useMeQuery(),
      toggle: useUpdateSettingsMutation(),
      visibility: useUpdateSentPraiseVisibilityMutation(),
    }),
    { wrapper },
  );
  await waitFor(() => expect(result.current.me.isSuccess).toBe(true));

  act(() => {
    result.current.visibility.mutate("PRIVATE");
  });
  await waitFor(() => expect(getMe()?.sentPraiseVisibility).toBe("PRIVATE"));
  act(() => {
    result.current.toggle.mutate({ field: "boardPublic", value: false });
  });
  await waitFor(() => expect(result.current.toggle.isSuccess).toBe(true));

  expect(meRequests).toBe(1);
  expect(getMe()?.sentPraiseVisibility).toBe("PRIVATE");
  expect(getMe()?.boardPublic).toBe(false);

  visibilityGate.resolve();
  await waitFor(() => expect(result.current.visibility.isSuccess).toBe(true));
  await waitFor(() => expect(meRequests).toBe(2));
  expect(getMe()).toMatchObject({
    boardPublic: false,
    sentPraiseVisibility: "PRIVATE",
  });
});
