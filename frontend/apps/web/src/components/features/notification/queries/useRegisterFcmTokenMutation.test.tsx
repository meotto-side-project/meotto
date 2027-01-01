import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { type ReactNode } from "react";
import { expect, it } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { NOTIFICATION_ENDPOINTS } from "../constants/url";
import { useRegisterFcmTokenMutation } from "./useRegisterFcmTokenMutation";

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

it.each([{ fcmToken: "token-1" }, { fcmToken: null }])(
  "요청 본문 %j 를 POST로 보내고 204면 성공한다",
  async (request) => {
    const bodies: unknown[] = [];
    server.use(
      http.post(
        apiUrl(NOTIFICATION_ENDPOINTS.fcmToken),
        async ({ request: req }) => {
          bodies.push(await req.json());
          return new HttpResponse(null, { status: 204 });
        },
      ),
    );
    const { result } = renderHook(() => useRegisterFcmTokenMutation(), {
      wrapper,
    });

    act(() => result.current.mutate(request));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(bodies).toEqual([request]);
  },
);

it("기본 목 핸들러로도 성공한다", async () => {
  const { result } = renderHook(() => useRegisterFcmTokenMutation(), {
    wrapper,
  });

  act(() => result.current.mutate({ fcmToken: null }));

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
});

it("서버 에러면 error 상태가 된다", async () => {
  server.use(
    http.post(apiUrl(NOTIFICATION_ENDPOINTS.fcmToken), () =>
      HttpResponse.json(
        { name: "INTERNAL_SERVER_ERROR", message: "error" },
        { status: 500 },
      ),
    ),
  );
  const { result } = renderHook(() => useRegisterFcmTokenMutation(), {
    wrapper,
  });

  act(() => result.current.mutate({ fcmToken: "token-1" }));

  await waitFor(() => expect(result.current.isError).toBe(true));
});
