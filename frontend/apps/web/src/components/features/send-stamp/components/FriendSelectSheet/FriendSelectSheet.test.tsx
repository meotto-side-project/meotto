import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, it, vi } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { resetFriendsMockState } from "@/mocks/handlers/friends";
import { server } from "@/mocks/server";

import { FRIEND_ENDPOINTS } from "../../../friends/constants/url";
import FriendSelectSheet from "./FriendSelectSheet";

const push = vi.fn<(path: string) => void>();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const renderSheet = (onClose: () => void = () => {}) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <FriendSelectSheet open onClose={onClose} />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  push.mockClear();
  resetFriendsMockState();
});

it("친구 제목의 dialog에 검색창과 친구 목록을 보여준다", async () => {
  renderSheet();

  expect(screen.getByRole("dialog", { name: "친구" })).toBeInTheDocument();
  expect(
    screen.getByRole("searchbox", { name: "친구 이름 검색" }),
  ).toHaveAttribute("placeholder", "친구 이름 검색");
  expect(
    await screen.findByRole("button", { name: "이토마" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "김지운" })).toBeInTheDocument();
});

it("선택 전에는 닫기가 있고 메시지 작성은 없다", async () => {
  renderSheet();
  await screen.findByRole("button", { name: "이토마" });

  expect(screen.getByRole("button", { name: "닫기" })).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "메시지 작성" }),
  ).not.toBeInTheDocument();
});

it("친구를 선택하면 체크되고 닫기 자리에 메시지 작성이 나온다", async () => {
  const user = userEvent.setup();
  renderSheet();

  await user.click(await screen.findByRole("button", { name: "이토마" }));

  expect(screen.getByRole("button", { name: "이토마" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(
    screen.getByRole("button", { name: "메시지 작성" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "닫기" }),
  ).not.toBeInTheDocument();
});

it("친구를 선택하면 선택된 친구 이름을 스크린리더용 알림 영역에 알린다", async () => {
  const user = userEvent.setup();
  const { container } = renderSheet();

  const live = container.ownerDocument.querySelector("[aria-live=polite]");
  expect(live).toHaveTextContent("");

  await user.click(await screen.findByRole("button", { name: "이토마" }));

  expect(live).toHaveTextContent(
    "이토마 선택됨, 메시지 작성 버튼을 사용할 수 있어요.",
  );

  await user.click(screen.getByRole("button", { name: "이토마" }));

  expect(live).toHaveTextContent("");
});

it("다른 친구를 선택하면 선택이 바뀌어 한 명만 선택된다", async () => {
  const user = userEvent.setup();
  renderSheet();

  await user.click(await screen.findByRole("button", { name: "이토마" }));
  await user.click(screen.getByRole("button", { name: "김지운" }));

  expect(screen.getByRole("button", { name: "이토마" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  expect(screen.getByRole("button", { name: "김지운" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

it("같은 친구를 다시 누르면 선택이 해제되고 닫기로 돌아간다", async () => {
  const user = userEvent.setup();
  renderSheet();

  const friend = await screen.findByRole("button", { name: "이토마" });
  await user.click(friend);
  await user.click(friend);

  expect(friend).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByRole("button", { name: "닫기" })).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "메시지 작성" }),
  ).not.toBeInTheDocument();
});

it("메시지 작성을 누르면 선택한 친구 id로 이동한다", async () => {
  const user = userEvent.setup();
  renderSheet();

  await user.click(await screen.findByRole("button", { name: "김지운" }));
  await user.click(screen.getByRole("button", { name: "메시지 작성" }));

  expect(push).toHaveBeenCalledExactlyOnceWith(
    "/send-stamp/message?friendId=2",
  );
});

it("이름 검색은 대소문자와 앞뒤 공백을 무시하고 클라이언트에서 거른다", async () => {
  const user = userEvent.setup();
  server.use(
    http.get(apiUrl(FRIEND_ENDPOINTS.list), () =>
      HttpResponse.json([
        { id: 5, nickname: "Tomato Kim", handle: null, profileImageUrl: null },
        { id: 3, nickname: "이토마", handle: null, profileImageUrl: null },
      ]),
    ),
  );
  renderSheet();
  await screen.findByRole("button", { name: "Tomato Kim" });

  await user.type(
    screen.getByRole("searchbox", { name: "친구 이름 검색" }),
    "  tomato ",
  );

  expect(
    screen.getByRole("button", { name: "Tomato Kim" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "이토마" }),
  ).not.toBeInTheDocument();
});

it("검색 결과가 없으면 빈 결과 문구를 보여준다", async () => {
  const user = userEvent.setup();
  renderSheet();
  await screen.findByRole("button", { name: "이토마" });

  await user.type(
    screen.getByRole("searchbox", { name: "친구 이름 검색" }),
    "없는이름",
  );

  expect(screen.getByText("검색 결과가 없어요.")).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});

it("불러오는 동안 로딩 문구를 보여준다", () => {
  renderSheet();

  expect(screen.getByText("불러오는 중이에요.")).toBeInTheDocument();
});

it("친구가 없으면 안내 문구를 보여준다", async () => {
  server.use(
    http.get(apiUrl(FRIEND_ENDPOINTS.list), () => HttpResponse.json([])),
  );
  renderSheet();

  expect(await screen.findByText("아직 친구가 없어요.")).toBeInTheDocument();
});

it("실패하면 안내 후 다시 시도로 목록을 불러온다", async () => {
  const user = userEvent.setup();
  let calls = 0;
  server.use(
    http.get(apiUrl(FRIEND_ENDPOINTS.list), () => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json(
            { name: "INTERNAL_SERVER_ERROR", message: "error" },
            { status: 500 },
          )
        : HttpResponse.json([
            { id: 3, nickname: "이토마", handle: null, profileImageUrl: null },
          ]);
    }),
  );
  renderSheet();

  expect(
    await screen.findByText("친구 목록을 불러오지 못했어요."),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "다시 시도" }));

  expect(
    await screen.findByRole("button", { name: "이토마" }),
  ).toBeInTheDocument();
});

it("닫기 버튼과 ESC로 닫는다", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  renderSheet(onClose);

  await user.click(screen.getByRole("button", { name: "닫기" }));
  await user.keyboard("{Escape}");

  expect(onClose).toHaveBeenCalledTimes(2);
});
