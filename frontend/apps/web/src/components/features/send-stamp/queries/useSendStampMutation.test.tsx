import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, test } from "vitest";

import { ApiError } from "@/lib/api/ApiError";
import { resetFriendsMockState } from "@/mocks/handlers/friends";
import { resetStampMockState } from "@/mocks/handlers/stamp";

import { STAMP_ERROR_NAMES } from "../constants/errorNames";
import { useSendStampMutation } from "./useSendStampMutation";

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={
      new QueryClient({ defaultOptions: { mutations: { retry: false } } })
    }
  >
    {children}
  </QueryClientProvider>
);

beforeEach(() => {
  resetStampMockState();
  resetFriendsMockState();
});

test("회원 전송에 성공하면 id와 createdAt, null인 viewKey를 돌려준다", async () => {
  const { result } = renderHook(() => useSendStampMutation(), { wrapper });

  act(() => {
    result.current.mutate({ receiverId: 3, keywords: ["다정해요"] });
  });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toEqual({
    id: 1,
    createdAt: expect.any(String),
    viewKey: null,
  });
});

test("서버 에러는 이름과 상태코드를 가진 ApiError로 실패한다", async () => {
  const { result } = renderHook(() => useSendStampMutation(), { wrapper });

  act(() => {
    result.current.mutate({ receiverId: 4, keywords: ["다정해요"] });
  });

  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.error).toBeInstanceOf(ApiError);
  expect(result.current.error).toMatchObject({
    code: STAMP_ERROR_NAMES.friendNotFound,
    status: 404,
  });
});
