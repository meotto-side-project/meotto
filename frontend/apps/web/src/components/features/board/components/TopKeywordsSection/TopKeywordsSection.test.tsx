import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { BOARD_ENDPOINTS } from "../../constants/url";
import TopKeywordsSection from "./TopKeywordsSection";

const renderSection = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <TopKeywordsSection />
    </QueryClientProvider>,
  );
};

it("받은 키워드를 내려준 순서대로 칩으로 보여준다 (F-32)", async () => {
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.topKeywordsPath), () =>
      HttpResponse.json([
        { keyword: "재미있어요", count: 12 },
        { keyword: "센스있어요", count: 9 },
        { keyword: "다정해요", count: 9 },
      ]),
    ),
  );
  renderSection();

  const list = await screen.findByRole("list", { name: "많이 받은 칭찬" });
  expect(
    within(list)
      .getAllByRole("listitem")
      .map((item) => item.textContent),
  ).toEqual(["재미있어요", "센스있어요", "다정해요"]);
  expect(screen.queryByText("12")).not.toBeInTheDocument();
});

it("limit 5로 요청한다 (F-32)", async () => {
  let limit: string | null = null;
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.topKeywordsPath), ({ request }) => {
      limit = new URL(request.url).searchParams.get("limit");
      return HttpResponse.json([{ keyword: "재미있어요", count: 1 }]);
    }),
  );
  renderSection();

  await screen.findByText("재미있어요");
  expect(limit).toBe("5");
});

it("로딩 중에는 status 안내를 보여준다", () => {
  renderSection();

  expect(screen.getByRole("status")).toHaveTextContent(
    "받은 칭찬을 불러오고 있어요.",
  );
});

it("받은 키워드가 없으면 안내 문구를 보여준다 (F-32)", async () => {
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.topKeywordsPath), () =>
      HttpResponse.json([]),
    ),
  );
  renderSection();

  expect(
    await screen.findByText("아직 받은 칭찬 키워드가 없어요."),
  ).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});

it("조회 실패 시 안내 후 다시 시도로 불러온다", async () => {
  const user = userEvent.setup();
  let calls = 0;
  server.use(
    http.get(apiUrl(BOARD_ENDPOINTS.topKeywordsPath), () => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json(
            { name: "INTERNAL_SERVER_ERROR", message: "error" },
            { status: 500 },
          )
        : HttpResponse.json([{ keyword: "다정해요", count: 3 }]);
    }),
  );
  renderSection();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "받은 칭찬을 불러오지 못했어요.",
  );

  await user.click(screen.getByRole("button", { name: "다시 시도" }));

  expect(await screen.findByText("다정해요")).toBeInTheDocument();
});
