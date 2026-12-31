import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { BOARD_ENDPOINTS } from "../../constants/url";
import BoardStampCarousel from "./BoardStampCarousel";

const WIDTH = 300;

let requestedPages: number[] = [];

beforeEach(() => {
  requestedPages = [];
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.stampsPath), ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get("page"));
      requestedPages.push(page);
      return HttpResponse.json({
        content: [],
        totalCount: 100,
        page,
        size: 20,
      });
    }),
  );
});

const renderCarousel = (pageCount: number) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <BoardStampCarousel pageCount={pageCount} />
    </QueryClientProvider>,
  );
  const carousel = screen.getByRole("region", { name: "토마토 상자 판 목록" });
  Object.defineProperty(carousel, "clientWidth", {
    configurable: true,
    value: WIDTH,
  });
  return carousel;
};

const scrollTo = (carousel: HTMLElement, scrollLeft: number) => {
  carousel.scrollLeft = scrollLeft;
  fireEvent.scroll(carousel);
};

describe("BoardStampCarousel", () => {
  it("pageCount만큼 슬라이드를 만든다", () => {
    renderCarousel(5);

    expect(screen.getAllByRole("group")).toHaveLength(5);
    expect(screen.getByRole("group", { name: "5/5판" })).toBeInTheDocument();
  });

  it("처음에는 현재 판과 바로 다음 판만 조회한다", async () => {
    renderCarousel(5);

    await waitFor(() => {
      expect(requestedPages.toSorted()).toEqual([0, 1]);
    });
  });

  it("스크롤하면 새 현재 판의 이웃 판까지 조회하고 먼 판은 조회하지 않는다", async () => {
    const carousel = renderCarousel(5);
    await waitFor(() => {
      expect(requestedPages).toHaveLength(2);
    });

    scrollTo(carousel, 2 * WIDTH);

    await waitFor(() => {
      expect(requestedPages.toSorted()).toEqual([0, 1, 2, 3]);
    });
    expect(requestedPages).not.toContain(4);
  });

  it("판 경계 사이에서는 가장 가까운 판을 현재 판으로 본다", async () => {
    const carousel = renderCarousel(5);
    await waitFor(() => {
      expect(requestedPages).toHaveLength(2);
    });

    scrollTo(carousel, 3 * WIDTH + 100);

    await waitFor(() => {
      expect(requestedPages).toContain(4);
    });
  });

  it("범위를 벗어난 스크롤은 첫 판과 마지막 판으로 제한한다", async () => {
    const carousel = renderCarousel(3);
    await waitFor(() => {
      expect(requestedPages).toHaveLength(2);
    });

    scrollTo(carousel, 10 * WIDTH);
    await waitFor(() => {
      expect(requestedPages.toSorted()).toEqual([0, 1, 2]);
    });

    scrollTo(carousel, -5 * WIDTH);
    expect(screen.getAllByRole("group")).toHaveLength(3);
    expect(requestedPages.every((page) => page >= 0 && page <= 2)).toBe(true);
  });

  it("너비가 0이면 스크롤을 무시한다", async () => {
    const carousel = renderCarousel(5);
    await waitFor(() => {
      expect(requestedPages).toHaveLength(2);
    });
    Object.defineProperty(carousel, "clientWidth", {
      configurable: true,
      value: 0,
    });

    scrollTo(carousel, 3 * WIDTH);

    expect(requestedPages.toSorted()).toEqual([0, 1]);
  });

  it("판이 둘 이상이면 현재 판을 알리는 점을 보여 준다", () => {
    const carousel = renderCarousel(3);

    expect(screen.getByRole("img", { name: "1/3판" })).toBeInTheDocument();

    scrollTo(carousel, WIDTH);

    expect(screen.getByRole("img", { name: "2/3판" })).toBeInTheDocument();
  });

  it("판이 하나면 점을 보여 주지 않는다", () => {
    renderCarousel(1);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
