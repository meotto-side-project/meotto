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

test("친구를 검색해 추가하고 목록에서 칭찬판을 거쳐 토마토 보내기로 이동한다 (F-50~F-53)", async ({
  page,
}) => {
  const me = {
    id: 1,
    nickname: "토마토",
    handle: "tomato",
    profileImageUrl: null,
    notificationEnabled: true,
    boardPublic: true,
    sentPraiseVisibility: "ALL",
    profileCompleted: true,
  };
  const target = {
    id: 7,
    nickname: "김단비",
    handle: "danbi",
    profileImageUrl: null,
  };
  let friends: (typeof target)[] = [];

  await page.route("**/api/members/me", (route) => route.fulfill({ json: me }));
  const searchQueries: string[] = [];
  const addedFriendIds: number[] = [];

  await page.route("**/api/friends/search?**", (route) => {
    searchQueries.push(
      new URL(route.request().url()).searchParams.get("query") ?? "",
    );
    return route.fulfill({
      json: [{ ...target, isFriend: friends.some((f) => f.id === target.id) }],
    });
  });
  await page.route("**/api/friends/7", (route) =>
    route.fulfill({
      json: { ...target, isFriend: friends.some((f) => f.id === target.id) },
    }),
  );
  await page.route("**/api/friends", (route) => {
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON() as { friendId: number };
      addedFriendIds.push(body.friendId);
      friends = [target, ...friends];
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ json: friends });
  });

  await page.goto("/friends");
  await page.getByRole("textbox", { name: "친구 이름 검색" }).fill("단비");

  const addButton = page.getByRole("button", { name: "김단비 친구 추가" });
  await expect(addButton).toBeVisible();
  await addButton.click();
  await expect(
    page.getByRole("button", { name: "김단비 친구", exact: true }),
  ).toBeDisabled();
  expect(searchQueries).toContain("단비");
  expect(addedFriendIds).toEqual([target.id]);

  await page.getByRole("button", { name: "취소" }).click();
  const list = page.getByRole("list", { name: "친구 목록" });
  const friendLink = list.getByRole("link", { name: /김단비/ });
  await expect(friendLink).toHaveAttribute("href", "/friends/7");
  await friendLink.click();

  await expect(page).toHaveURL(/\/friends\/7$/);
  await expect(page.getByRole("heading", { name: "김단비" })).toBeVisible();
  await page.getByRole("button", { name: "토마토 보내기" }).click();
  await expect(page).toHaveURL(/\/send-stamp\/message\?friendId=7$/);
});
