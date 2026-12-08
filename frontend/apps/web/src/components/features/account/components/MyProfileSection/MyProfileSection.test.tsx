import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, test, vi } from "vitest";

import {
  TOMATO_BODY_PATH,
  TOMATO_LEAF_PATH,
} from "@/components/ui/TomatoSymbol/TomatoSymbol";
import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { ACCOUNT_MESSAGES } from "../../constants/messages";
import { ACCOUNT_ENDPOINTS } from "../../constants/url";
import MyProfileSection from "./MyProfileSection";

const me = {
  id: 1,
  nickname: "김지운",
  handle: "jiun_kim",
  profileImageUrl: null,
  notificationEnabled: true,
  boardPublic: true,
  sentPraiseVisibility: "ALL",
  profileCompleted: true,
};

const useMe = (body: Record<string, unknown>) =>
  server.use(
    http.get(apiUrl(ACCOUNT_ENDPOINTS.me), () => HttpResponse.json(body)),
  );

const renderSection = (onEditProfile = vi.fn()) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MyProfileSection onEditProfile={onEditProfile} />
    </QueryClientProvider>,
  );
  return onEditProfile;
};

const section = () => screen.findByRole("region", { name: "내 프로필" });

test("이름과 그 아래 @아이디를 보여준다", async () => {
  useMe(me);
  renderSection();

  const region = await section();
  expect(await within(region).findByText("김지운")).toBeInTheDocument();
  expect(within(region).getByText("@jiun_kim")).toBeInTheDocument();
});

test("아이디가 없으면(null) @ 줄을 보여주지 않는다", async () => {
  useMe({ ...me, handle: null });
  renderSection();

  expect(await screen.findByText("김지운")).toBeInTheDocument();
  expect(screen.queryByText(/^@/)).not.toBeInTheDocument();
});

test("사진이 없으면 토마토 실루엣 기본 이미지를 보여준다", async () => {
  useMe(me);
  renderSection();

  const image = await screen.findByRole("img", { name: "내 프로필 사진" });
  const paths = image.querySelectorAll("path");
  expect(image.tagName).toBe("svg");
  expect(paths[0]).toHaveAttribute("d", TOMATO_BODY_PATH);
  expect(paths[1]).toHaveAttribute("d", TOMATO_LEAF_PATH);
});

test("사진이 있으면 그 사진을 보여준다", async () => {
  useMe({ ...me, profileImageUrl: "https://images.meotto.test/me.jpg" });
  renderSection();

  expect(
    await screen.findByRole("img", { name: "내 프로필 사진" }),
  ).toHaveAttribute("src", "https://images.meotto.test/me.jpg");
});

test("프로필 변경 버튼을 누르면 onEditProfile을 호출한다", async () => {
  useMe(me);
  const onEditProfile = renderSection();

  await userEvent.click(
    await screen.findByRole("button", { name: "프로필 변경" }),
  );

  expect(onEditProfile).toHaveBeenCalledOnce();
});

test("불러오는 동안에는 로딩 상태를 보여준다", async () => {
  useMe(me);
  renderSection();

  expect(await section()).toHaveAttribute("aria-busy", "true");
  expect(screen.getByText("불러오는 중…")).toBeInTheDocument();
  expect(await screen.findByText("김지운")).toBeInTheDocument();
});

test("불러오지 못하면 안내를 보여주고 다시 시도하면 프로필을 보여준다", async () => {
  server.use(
    http.get(apiUrl(ACCOUNT_ENDPOINTS.me), () =>
      HttpResponse.json(
        { name: "INTERNAL", message: "서버 메시지" },
        { status: 500 },
      ),
    ),
  );
  renderSection();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    ACCOUNT_MESSAGES.loadFailed,
  );
  useMe(me);
  await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));

  expect(await screen.findByText("@jiun_kim")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
