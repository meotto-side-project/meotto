import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { type ReactNode } from "react";
import { beforeEach, expect, it } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { resetHomeMockState, setHomeMockScenario } from "@/mocks/handlers/home";
import { server } from "@/mocks/server";

import { HOME_ENDPOINTS } from "../constants/url";
import { useHomeStatusQuery } from "./useHomeStatusQuery";

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

beforeEach(resetHomeMockState);

it("계약 응답을 파싱해 돌려준다", async () => {
  setHomeMockScenario("newLetter");
  const { result } = renderHook(() => useHomeStatusQuery(), { wrapper });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));

  expect(result.current.data?.newLetterCount).toBe(3);
  expect(result.current.data?.shelves).toHaveLength(2);
});

it("계약과 다른 응답이면 error 상태가 된다", async () => {
  server.use(
    http.get(apiUrl(HOME_ENDPOINTS.status), () =>
      HttpResponse.json({ month: 1 }),
    ),
  );
  const { result } = renderHook(() => useHomeStatusQuery(), { wrapper });

  await waitFor(() => expect(result.current.isError).toBe(true));
});

it("서버 에러면 error 상태가 된다", async () => {
  server.use(
    http.get(apiUrl(HOME_ENDPOINTS.status), () =>
      HttpResponse.json(
        { name: "INTERNAL_SERVER_ERROR", message: "error" },
        { status: 500 },
      ),
    ),
  );
  const { result } = renderHook(() => useHomeStatusQuery(), { wrapper });

  await waitFor(() => expect(result.current.isError).toBe(true));
});
