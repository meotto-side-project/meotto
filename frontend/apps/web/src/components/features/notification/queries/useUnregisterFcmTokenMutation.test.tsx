import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { type ReactNode } from "react";
import { expect, it } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { NOTIFICATION_ENDPOINTS } from "../constants/url";
import { useUnregisterFcmTokenMutation } from "./useUnregisterFcmTokenMutation";

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

it("본문 없이 DELETE를 보내고 204면 성공한다", async () => {
  const bodies: string[] = [];
  server.use(
    http.delete(
      apiUrl(NOTIFICATION_ENDPOINTS.fcmToken),
      async ({ request }) => {
        bodies.push(await request.text());
        return new HttpResponse(null, { status: 204 });
      },
    ),
  );
  const { result } = renderHook(() => useUnregisterFcmTokenMutation(), {
    wrapper,
  });

  act(() => result.current.mutate());

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(bodies).toEqual([""]);
});

it("기본 목 핸들러로도 성공한다", async () => {
  const { result } = renderHook(() => useUnregisterFcmTokenMutation(), {
    wrapper,
  });

  act(() => result.current.mutate());

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
});

it("서버 에러면 error 상태가 된다", async () => {
  server.use(
    http.delete(apiUrl(NOTIFICATION_ENDPOINTS.fcmToken), () =>
      HttpResponse.json(
        { name: "INTERNAL_SERVER_ERROR", message: "error" },
        { status: 500 },
      ),
    ),
  );
  const { result } = renderHook(() => useUnregisterFcmTokenMutation(), {
    wrapper,
  });

  act(() => result.current.mutate());

  await waitFor(() => expect(result.current.isError).toBe(true));
});
