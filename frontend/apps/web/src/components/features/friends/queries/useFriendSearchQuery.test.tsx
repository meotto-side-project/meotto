import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { resetFriendsMockState } from "@/mocks/handlers/friends";
import { server } from "@/mocks/server";

import { useFriendSearchQuery } from "./useFriendSearchQuery";

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

beforeEach(() => {
  resetFriendsMockState();
});

it("입력이 비어 있으면 요청하지 않는다", () => {
  const requested = vi.fn();
  server.use(
    http.get(apiUrl("/api/friends/search"), () => {
      requested();
      return HttpResponse.json([]);
    }),
  );

  const { result } = renderHook(() => useFriendSearchQuery(""), { wrapper });

  expect(result.current.fetchStatus).toBe("idle");
  expect(requested).not.toHaveBeenCalled();
});

it("공백만 입력해도 요청하지 않는다", () => {
  const { result } = renderHook(() => useFriendSearchQuery("   "), {
    wrapper,
  });

  expect(result.current.fetchStatus).toBe("idle");
  expect(result.current.data).toBeUndefined();
});

it("입력하면 검색 결과를 스키마로 검증해 돌려준다 (본인 제외)", async () => {
  const { result } = renderHook(() => useFriendSearchQuery("토마"), {
    wrapper,
  });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toEqual([
    {
      id: 3,
      nickname: "이토마",
      handle: "tomato_lee",
      profileImageUrl: null,
      isFriend: true,
    },
  ]);
});

it("앞뒤 공백을 지우고 query로 보낸다", async () => {
  const received = vi.fn();
  server.use(
    http.get(apiUrl("/api/friends/search"), ({ request }) => {
      received(new URL(request.url).searchParams.get("query"));
      return HttpResponse.json([]);
    }),
  );

  const { result } = renderHook(() => useFriendSearchQuery("  지운 "), {
    wrapper,
  });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(received).toHaveBeenCalledWith("지운");
});

it("응답이 계약 형태와 다르면 error 상태가 된다", async () => {
  server.use(
    http.get(apiUrl("/api/friends/search"), () =>
      HttpResponse.json([{ id: "1" }]),
    ),
  );

  const { result } = renderHook(() => useFriendSearchQuery("지운"), {
    wrapper,
  });

  await waitFor(() => expect(result.current.isError).toBe(true));
});

it("검색어가 바뀌어 새로 조회하는 동안 이전 결과를 유지한다", async () => {
  const { result, rerender } = renderHook(
    ({ query }) => useFriendSearchQuery(query),
    { wrapper, initialProps: { query: "토마" } },
  );
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  const previous = result.current.data;
  expect(previous).toBeDefined();

  server.use(
    http.get(apiUrl("/api/friends/search"), async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
      return HttpResponse.json([]);
    }),
  );
  rerender({ query: "토마토" });

  expect(result.current.isFetching).toBe(true);
  expect(result.current.isPlaceholderData).toBe(true);
  expect(result.current.data).toBe(previous);
  await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
});
