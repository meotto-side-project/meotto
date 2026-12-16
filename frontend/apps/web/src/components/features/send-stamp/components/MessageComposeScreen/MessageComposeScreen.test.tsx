import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { resetFriendsMockState } from "@/mocks/handlers/friends";
import { server } from "@/mocks/server";

import { FRIEND_ENDPOINTS } from "../../../friends/constants/url";
import { MESSAGE_MAX_LENGTH, STAMP_KEYWORDS } from "../../constants/compose";
import MessageComposeScreen from "./MessageComposeScreen";

const back = vi.fn<() => void>();
const replace = vi.fn<(path: string) => void>();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), back, replace }),
}));

interface RenderOptions {
  friendId?: string;
  onComplete?: () => void;
}

const renderScreen = (options: RenderOptions = {}) => {
  const friendId = "friendId" in options ? options.friendId : "3";
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MessageComposeScreen
        friendId={friendId}
        onComplete={options.onComplete}
      />
    </QueryClientProvider>,
  );
};

const stampButton = () =>
  screen.getByRole("button", { name: "꾹 눌러서 토마토찍기" });
const messageBox = () =>
  screen.getByRole("textbox", {
    name: "칭찬 한 마디를 직접 남겨보세요! (선택)",
  });

beforeEach(() => {
  back.mockClear();
  replace.mockClear();
  resetFriendsMockState();
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("friendId의 친구 이름을 To 헤더로 보여준다", async () => {
  renderScreen({ friendId: "3" });

  expect(
    await screen.findByRole("heading", { name: /To\s*이토마/ }),
  ).toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});

it("키워드 칩 10개를 정해진 순서로 보여준다", async () => {
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  const group = screen.getByRole("group", { name: "칭찬 키워드" });
  const labels = Array.from(group.querySelectorAll("button")).map(
    (button) => button.textContent,
  );

  expect(labels).toEqual([...STAMP_KEYWORDS]);
  expect(labels).toHaveLength(10);
});

it("키워드를 개수 제한 없이 다중 선택하고 다시 눌러 해제한다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  for (const keyword of STAMP_KEYWORDS) {
    await user.click(screen.getByRole("button", { name: keyword }));
  }
  for (const keyword of STAMP_KEYWORDS) {
    expect(screen.getByRole("button", { name: keyword })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }

  await user.click(screen.getByRole("button", { name: "다정해요" }));
  expect(screen.getByRole("button", { name: "다정해요" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  expect(screen.getByRole("button", { name: "재미있어요" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

it("글자 수 카운터가 입력에 따라 갱신된다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  expect(screen.getByText("0/200")).toBeInTheDocument();
  await user.type(messageBox(), "안녕");

  expect(screen.getByText("2/200")).toBeInTheDocument();
});

it("200자를 넘는 입력은 막는다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  await user.click(messageBox());
  await user.paste("가".repeat(MESSAGE_MAX_LENGTH + 20));

  expect(messageBox()).toHaveValue("가".repeat(MESSAGE_MAX_LENGTH));
  expect(screen.getByText("200/200")).toBeInTheDocument();
});

it("키워드도 메시지도 없으면 버튼이 비활성이다", async () => {
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  expect(stampButton()).toBeDisabled();
});

it("키워드만 선택해도 버튼이 활성이고 해제하면 다시 비활성이다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  await user.click(screen.getByRole("button", { name: "다정해요" }));
  expect(stampButton()).toBeEnabled();

  await user.click(screen.getByRole("button", { name: "다정해요" }));
  expect(stampButton()).toBeDisabled();
});

it("메시지만 입력해도 버튼이 활성이다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  await user.type(messageBox(), "고마워");

  expect(stampButton()).toBeEnabled();
});

it("공백만 입력하면 메시지 없음으로 보고 버튼이 비활성이다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  await user.type(messageBox(), "   ");

  expect(stampButton()).toBeDisabled();
});

it("버튼을 누르면 onComplete에 선택한 키워드와 메시지를 넘긴다", async () => {
  const user = userEvent.setup();
  const onComplete = vi.fn();
  renderScreen({ onComplete });
  await screen.findByRole("heading", { name: /이토마/ });

  await user.click(screen.getByRole("button", { name: "귀여워요" }));
  await user.click(screen.getByRole("button", { name: "다정해요" }));
  await user.type(messageBox(), "고마워");
  await user.click(stampButton());

  expect(onComplete).toHaveBeenCalledWith({
    keywords: ["다정해요", "귀여워요"],
    message: "고마워",
  });
});

it("onComplete가 없어도 버튼을 눌러 오류가 나지 않는다", async () => {
  const user = userEvent.setup();
  renderScreen();
  await screen.findByRole("heading", { name: /이토마/ });

  await user.click(screen.getByRole("button", { name: "다정해요" }));
  await user.click(stampButton());

  expect(replace).not.toHaveBeenCalled();
});

it.each([
  ["friendId가 없으면", undefined],
  ["friendId가 숫자가 아니면", "abc"],
  ["friendId가 0이면", "0"],
])("%s 친구 선택으로 replace한다", async (_name, friendId) => {
  renderScreen({ friendId });

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/send-stamp"));
});

it("friendId가 목록에 없으면 친구 선택으로 replace한다", async () => {
  renderScreen({ friendId: "999" });

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/send-stamp"));
});

it("친구 목록을 불러오지 못하면 오류 문구와 다시 시도를 보여준다", async () => {
  server.use(
    http.get(apiUrl(FRIEND_ENDPOINTS.list), () =>
      HttpResponse.json({ name: "INTERNAL", message: "x" }, { status: 500 }),
    ),
  );
  renderScreen();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "친구 목록을 불러오지 못했어요.",
  );
  expect(replace).not.toHaveBeenCalled();
});

it("이력이 있으면 뒤로가기 시 이전 화면으로 돌아간다", async () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(2);
  const user = userEvent.setup();
  renderScreen();

  await user.click(screen.getByRole("button", { name: "뒤로가기" }));

  expect(back).toHaveBeenCalledTimes(1);
});

it("이력이 없으면 뒤로가기 시 홈으로 이동한다", async () => {
  vi.spyOn(window.history, "length", "get").mockReturnValue(1);
  const user = userEvent.setup();
  renderScreen();

  await user.click(screen.getByRole("button", { name: "뒤로가기" }));

  expect(replace).toHaveBeenCalledWith("/");
  expect(back).not.toHaveBeenCalled();
});
