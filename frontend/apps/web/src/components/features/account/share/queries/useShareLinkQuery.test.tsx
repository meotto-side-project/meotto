import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { expect, test } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { MEMBER_SHARE_LINK_MOCK_URL } from "@/mocks/handlers/memberShareLink";
import { server } from "@/mocks/server";

import { ACCOUNT_ENDPOINTS } from "../../constants/url";
import { useShareLinkQuery } from "./useShareLinkQuery";

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

test("공유 링크를 조회해 url을 돌려준다", async () => {
  const { result } = renderHook(() => useShareLinkQuery(), { wrapper });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toEqual({ url: MEMBER_SHARE_LINK_MOCK_URL });
});

test("응답이 계약 형태와 다르면 error 상태가 된다", async () => {
  server.use(
    http.get(apiUrl(ACCOUNT_ENDPOINTS.shareLink), () =>
      HttpResponse.json({ link: MEMBER_SHARE_LINK_MOCK_URL }),
    ),
  );

  const { result } = renderHook(() => useShareLinkQuery(), { wrapper });

  await waitFor(() => expect(result.current.isError).toBe(true));
});

test("서버 에러면 error 상태가 된다", async () => {
  server.use(
    http.get(apiUrl(ACCOUNT_ENDPOINTS.shareLink), () =>
      HttpResponse.json(
        { name: "INTERNAL_SERVER_ERROR", message: "x" },
        { status: 500 },
      ),
    ),
  );

  const { result } = renderHook(() => useShareLinkQuery(), { wrapper });

  await waitFor(() => expect(result.current.isError).toBe(true));
});
