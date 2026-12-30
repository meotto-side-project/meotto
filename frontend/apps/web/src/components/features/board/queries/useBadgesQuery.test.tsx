import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse, type JsonBodyType } from "msw";
import { type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { BOARD_ENDPOINTS } from "../constants/url";
import { useBadgesQuery } from "./useBadgesQuery";

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

const mockBadges = (body: JsonBodyType, status = 200) =>
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.badges), () =>
      HttpResponse.json(body, { status }),
    ),
  );

describe("useBadgesQuery (C-5)", () => {
  it("응답을 파싱해 6종 배지를 시안 순서로 준다", async () => {
    mockBadges([
      { badgeType: "PIZZA", acquired: true },
      { badgeType: "KETCHUP", acquired: false },
    ]);

    const { result } = renderHook(() => useBadgesQuery(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.map(({ badgeType }) => badgeType)).toEqual([
      "KETCHUP",
      "PASTA",
      "JUICE",
      "PIZZA",
      "SALAD",
      "HAMBURGER",
    ]);
    expect(
      result.current.data?.find(({ badgeType }) => badgeType === "PIZZA")
        ?.acquired,
    ).toBe(true);
  });

  it("계약과 다른 응답이면 error 상태가 된다", async () => {
    mockBadges([{ badgeType: "PIZZA" }]);

    const { result } = renderHook(() => useBadgesQuery(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it("서버 에러면 error 상태가 된다", async () => {
    mockBadges({ name: "INTERNAL", message: "x" }, 500);

    const { result } = renderHook(() => useBadgesQuery(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
