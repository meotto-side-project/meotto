import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { beforeEach, expect, test } from "vitest";

import { MEMBER_ENDPOINTS } from "@/lib/member/url";
import { apiUrl } from "@/mocks/apiUrl";
import { resetAccountMockState } from "@/mocks/handlers/account";
import { server } from "@/mocks/server";

import { useMeQuery } from "./useMeQuery";

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

beforeEach(() => {
  resetAccountMockState();
});

test("내 정보를 조회해 스키마로 검증한 값을 돌려준다", async () => {
  const { result } = renderHook(() => useMeQuery(), { wrapper });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toMatchObject({
    id: 1,
    notificationEnabled: true,
    boardPublic: true,
    sentPraiseVisibility: "ALL",
  });
});

test("응답이 계약 형태와 다르면 error 상태가 된다", async () => {
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () => HttpResponse.json({ id: "1" })),
  );

  const { result } = renderHook(() => useMeQuery(), { wrapper });

  await waitFor(() => expect(result.current.isError).toBe(true));
});

test("QueryClient 기본값이 재시도여도 실패하면 재시도 없이 error 상태가 된다", async () => {
  let calls = 0;
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () => {
      calls += 1;
      return HttpResponse.json(
        { name: "INTERNAL_SERVER_ERROR", message: "x" },
        { status: 500 },
      );
    }),
  );
  const retryingWrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { retry: 3, retryDelay: 1 } },
        })
      }
    >
      {children}
    </QueryClientProvider>
  );

  const { result } = renderHook(() => useMeQuery(), {
    wrapper: retryingWrapper,
  });

  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(calls).toBe(1);
});

test("서버 에러면 error 상태가 된다", async () => {
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () =>
      HttpResponse.json(
        { name: "INTERNAL_SERVER_ERROR", message: "x" },
        { status: 500 },
      ),
    ),
  );

  const { result } = renderHook(() => useMeQuery(), { wrapper });

  await waitFor(() => expect(result.current.isError).toBe(true));
});
