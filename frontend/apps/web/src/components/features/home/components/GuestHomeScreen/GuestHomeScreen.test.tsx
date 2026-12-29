import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { navigateTo } from "@/lib/helpers/navigateTo";
import { MEMBER_ENDPOINTS } from "@/lib/member/url";
import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import type { HomeGuestResponse } from "../../schemas/home";
import GuestHomeScreen from "./GuestHomeScreen";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("@/lib/helpers/navigateTo", () => ({ navigateTo: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const unauthorized = () =>
  HttpResponse.json({ name: "UNAUTHORIZED", message: "x" }, { status: 401 });

const asGuest = () =>
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), unauthorized),
    http.post(apiUrl("/api/auth/reissue"), unauthorized),
  );

const asMember = () =>
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () =>
      HttpResponse.json({
        id: 1,
        nickname: "Tomato",
        handle: "tomato",
        profileImageUrl: null,
        notificationEnabled: true,
        boardPublic: true,
        sentPraiseVisibility: "ALL",
        profileCompleted: true,
      }),
    ),
  );

const home = (stampCount: number): HomeGuestResponse => ({
  receiverNickname: "Jimini",
  month: 10,
  stampCount,
  shelves: Array.from({ length: stampCount }, (_, i) => ({
    id: i + 1,
    displayName: i === 0 ? null : "Minjun",
    read: true,
    createdAt: "2026-10-01T09:00:00",
  })),
});

const APP_STORE_URL = "https://apps.apple.com/kr/app/meotto/id1";

beforeEach(() => {
  vi.mocked(navigateTo).mockClear();
  push.mockClear();
  asGuest();
  vi.stubEnv("NEXT_PUBLIC_APP_STORE_URL", APP_STORE_URL);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const tomatoes = () => screen.getAllByRole("img", { name: /토마토$/ });

it("친구의 배지와 박스를 보여 준다 (AC 1, 6)", () => {
  render(<GuestHomeScreen home={home(8)} />);

  expect(screen.getByText("Jimini의 10월 토마토")).toBeInTheDocument();
  expect(screen.getByText("8")).toBeInTheDocument();
  expect(tomatoes()).toHaveLength(8);
  expect(screen.getByText("토마토 도장으로 전하는 마음")).toBeInTheDocument();
});

it("배지 숫자와 박스의 토마토 수가 같다 (AC 6)", () => {
  render(<GuestHomeScreen home={home(5)} />);

  expect(screen.getByText("5")).toBeInTheDocument();
  expect(tomatoes()).toHaveLength(5);
});

it("선반은 한 줄 최대 3개다 (AC 5)", () => {
  render(<GuestHomeScreen home={home(7)} />);

  const rows = screen.getAllByRole("list");
  expect(
    rows.map((row) => within(row).getAllByRole("listitem").length),
  ).toEqual([3, 3, 1]);
});

it("이름이 null이면 이름표를 비우고 이름이 있으면 보여 준다 (AC 2)", () => {
  render(<GuestHomeScreen home={home(2)} />);

  expect(screen.getByText("Minjun")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "토마토" })).toBeInTheDocument();
});

it("받은 토마토가 없으면 빈 박스 문구와 빈 선반을 보여 준다", () => {
  render(<GuestHomeScreen home={home(0)} />);

  expect(screen.getByText("토마토 박스가 텅 비어있어요")).toBeInTheDocument();
  expect(screen.getByText("Jimini의 10월 토마토")).toBeInTheDocument();
  expect(screen.getByText("0")).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});

it("탭바와 + 버튼이 없다 (AC 3)", () => {
  render(<GuestHomeScreen home={home(8)} />);

  expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: /^\+$|추가|보내기/ }),
  ).not.toBeInTheDocument();
});

it("다시 보내는 경로가 없다: 링크가 없고 버튼은 내 칭찬판 만들기 하나다 (AC 4)", () => {
  render(<GuestHomeScreen home={home(8)} />);

  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  expect(screen.getAllByRole("button")).toHaveLength(1);
  expect(
    screen.getByRole("button", { name: "내 칭찬판 만들기" }),
  ).toBeInTheDocument();
});

it("비회원이 내 칭찬판 만들기를 누르면 앱스토어 URL로 이동한다 (AC 7)", async () => {
  const user = userEvent.setup();
  render(<GuestHomeScreen home={home(8)} />);

  await user.click(screen.getByRole("button", { name: "내 칭찬판 만들기" }));

  await waitFor(() =>
    expect(navigateTo).toHaveBeenCalledExactlyOnceWith(APP_STORE_URL),
  );
  expect(push).not.toHaveBeenCalled();
});

it("회원이 내 칭찬판 만들기를 누르면 내 칭찬판으로 이동한다 (AC 7)", async () => {
  asMember();
  const user = userEvent.setup();
  render(<GuestHomeScreen home={home(8)} />);

  await user.click(screen.getByRole("button", { name: "내 칭찬판 만들기" }));

  await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith("/my"));
  expect(navigateTo).not.toHaveBeenCalled();
});

it("내 정보 조회가 실패하면 이동하지 않고 버튼을 다시 누를 수 있다", async () => {
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () =>
      HttpResponse.json({ name: "INTERNAL", message: "x" }, { status: 500 }),
    ),
  );
  const user = userEvent.setup();
  render(<GuestHomeScreen home={home(8)} />);

  const button = screen.getByRole("button", { name: "내 칭찬판 만들기" });
  await user.click(button);

  await waitFor(() => expect(button).toBeEnabled());
  expect(push).not.toHaveBeenCalled();
  expect(navigateTo).not.toHaveBeenCalled();
});

it("내 정보 조회 중에는 버튼이 비활성이라 중복 클릭을 막는다", async () => {
  asMember();
  const user = userEvent.setup();
  render(<GuestHomeScreen home={home(8)} />);

  const button = screen.getByRole("button", { name: "내 칭찬판 만들기" });
  await user.click(button);

  expect(button).toBeDisabled();
  await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
});

it("앱스토어 URL이 비어 있으면 버튼이 비활성이고 이동하지 않는다 (AC 7)", async () => {
  vi.stubEnv("NEXT_PUBLIC_APP_STORE_URL", "");
  const user = userEvent.setup();
  render(<GuestHomeScreen home={home(8)} />);

  const button = screen.getByRole("button", { name: "내 칭찬판 만들기" });
  await user.click(button);

  expect(button).toBeDisabled();
  expect(navigateTo).not.toHaveBeenCalled();
});
