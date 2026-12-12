import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block", viewport: { width: 402, height: 874 } });

test("친구 전체 목록을 스크롤하고 선택한 칭찬판 경로로 이동한다 (F-52)", async ({
  page,
}) => {
  await page.route("**/api/members/me", (route) =>
    route.fulfill({
      json: {
        id: 1,
        nickname: "토마토",
        handle: "tomato",
        profileImageUrl: null,
        notificationEnabled: true,
        boardPublic: true,
        sentPraiseVisibility: "ALL",
        profileCompleted: true,
      },
    }),
  );
  await page.route("**/api/friends", (route) =>
    route.fulfill({
      json: Array.from({ length: 20 }, (_, index) => ({
        id: 21 - index,
        nickname: `친구 ${21 - index}`,
        handle: `friend_${21 - index}`,
        profileImageUrl: null,
      })),
    }),
  );
  await page.goto("/friends");
  const list = page.getByRole("list", { name: "친구 목록" });
  await expect(list.getByRole("listitem")).toHaveCount(20);
  await expect(list.getByRole("link").first()).toContainText("@friend_21");
  const lastFriend = list.getByRole("link").last();
  await expect(lastFriend).toHaveAttribute("href", "/friends/2");
  await lastFriend.scrollIntoViewIfNeeded();
  await expect(lastFriend).toBeInViewport();
  await expect(page.getByRole("button", { name: "전체보기" })).toHaveCount(0);
  await lastFriend.click();
  // 도착 화면 자체는 MEO-108 범위다. 선택한 회원 경로까지 검증한다.
  await expect(page).toHaveURL(/\/friends\/2$/);
});
