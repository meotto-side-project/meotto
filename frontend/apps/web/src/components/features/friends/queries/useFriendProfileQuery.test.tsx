import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { beforeEach, expect, it } from "vitest";

import { ApiError } from "@/lib/api/ApiError";
import { FRIEND_ENDPOINTS } from "@/lib/friends/constants/url";
import { apiUrl } from "@/mocks/apiUrl";
import { resetFriendsMockState } from "@/mocks/handlers/friends";
import { server } from "@/mocks/server";

import { FRIEND_ERROR_NAMES } from "../constants/errorNames";
import { useFriendProfileQuery } from "./useFriendProfileQuery";

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);

beforeEach(() => {
  resetFriendsMockState();
});

it("프로필을 스키마로 검증해 돌려준다", async () => {
  const { result } = renderHook(() => useFriendProfileQuery(3), { wrapper });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toEqual({
    id: 3,
    nickname: "이토마",
    handle: "tomato_lee",
    profileImageUrl: null,
    isFriend: true,
  });
});

it("없는 회원이면 MEMBER_NOT_FOUND 에러가 된다", async () => {
  const { result } = renderHook(() => useFriendProfileQuery(999), { wrapper });

  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.error).toBeInstanceOf(ApiError);
  expect((result.current.error as ApiError).code).toBe(
    FRIEND_ERROR_NAMES.memberNotFound,
  );
});

it("응답이 계약 형태와 다르면 error 상태가 된다", async () => {
  server.use(
    http.get(apiUrl(FRIEND_ENDPOINTS.profile(3)), () =>
      HttpResponse.json({ id: "3" }),
    ),
  );
  const { result } = renderHook(() => useFriendProfileQuery(3), { wrapper });

  await waitFor(() => expect(result.current.isError).toBe(true));
});
