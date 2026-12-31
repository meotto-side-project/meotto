import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { StrictMode } from "react";
import { expect, it } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { BOARD_ENDPOINTS } from "../../constants/url";
import AttendanceCheckIn from "./AttendanceCheckIn";

const setup = (respond: () => Response) => {
  let calls = 0;
  server.use(
    http.post(apiUrl(BOARD_ENDPOINTS.checkIn), () => {
      calls += 1;
      return respond();
    }),
  );
  const client = new QueryClient();
  const tree = (
    <StrictMode>
      <QueryClientProvider client={client}>
        <AttendanceCheckIn />
      </QueryClientProvider>
    </StrictMode>
  );
  return { tree, calls: () => calls, client };
};

const noContent = () => new HttpResponse(null, { status: 204 });

it("마운트 시 체크인을 한 번만 호출하고 아무것도 렌더링하지 않는다", async () => {
  const { tree, calls } = setup(noContent);
  const { container, rerender } = render(tree);

  await waitFor(() => expect(calls()).toBe(1));
  rerender(tree);
  rerender(tree);
  await new Promise((resolve) => setTimeout(resolve, 50));

  expect(calls()).toBe(1);
  expect(container).toBeEmptyDOMElement();
});

it("서버 에러여도 던지지 않고 다시 요청하지 않는다", async () => {
  const { tree, calls } = setup(() =>
    HttpResponse.json(
      { name: "INTERNAL_SERVER_ERROR", message: "error" },
      { status: 500 },
    ),
  );
  const { container } = render(tree);

  await waitFor(() => expect(calls()).toBe(1));
  await new Promise((resolve) => setTimeout(resolve, 100));

  expect(calls()).toBe(1);
  expect(container).toBeEmptyDOMElement();
});

it("네트워크 오류여도 던지지 않고 아무것도 렌더링하지 않는다", async () => {
  const { tree, calls } = setup(() => HttpResponse.error());
  const { container } = render(tree);

  await waitFor(() => expect(calls()).toBe(1));
  await new Promise((resolve) => setTimeout(resolve, 50));

  expect(container).toBeEmptyDOMElement();
});
