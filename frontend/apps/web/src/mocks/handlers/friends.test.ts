import { beforeEach, describe, expect, test } from "vitest";

import { FRIEND_ERROR_NAMES } from "@/components/features/friends/constants/errorNames";
import { FRIEND_ENDPOINTS } from "@/components/features/friends/constants/url";
import {
  friendListResponseSchema,
  friendProfileResponseSchema,
  friendSearchResponseSchema,
} from "@/components/features/friends/schemas/friends";

import { apiUrl } from "../apiUrl";
import { updateMockMember } from "../data/memberState";
import { server } from "../server";
import {
  FRIEND_MOCK_ME_ID,
  friendsHandlers,
  resetFriendsMockState,
} from "./friends";

const getJson = async (path: string) => {
  const response = await fetch(apiUrl(path));
  return { status: response.status, body: await response.json() };
};

const search = (query: string) => getJson(FRIEND_ENDPOINTS.search(query));

const addFriend = (body: unknown) =>
  fetch(apiUrl(FRIEND_ENDPOINTS.add), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const listIds = async () => {
  const { body } = await getJson(FRIEND_ENDPOINTS.list);
  return friendListResponseSchema.parse(body).map(({ id }) => id);
};

beforeEach(() => {
  resetFriendsMockState();
});

describe("GET /api/friends/search (C-1)", () => {
  test("계약 형태로 200을 돌려주고 친구 여부를 함께 준다", async () => {
    const { status, body } = await search("김지운");

    expect(status).toBe(200);
    expect(
      friendSearchResponseSchema.element.strict().array().parse(body),
    ).toEqual(body);
    expect(body).toEqual([expect.objectContaining({ id: 2, isFriend: true })]);
  });

  test("닉네임과 handle을 부분일치, 대소문자 무시로 찾는다", async () => {
    const ids = (body: { id: number }[]) => body.map(({ id }) => id);
    const byNickname = await search("토마");
    const ignoringCase = await search("TOMATO");
    const byHandle = await search("PARK");

    expect(ids(byNickname.body)).toEqual([3]);
    expect(ids(ignoringCase.body)).toEqual([3, 5]);
    expect(byHandle.body).toEqual([
      expect.objectContaining({ id: 4, isFriend: false }),
    ]);
  });

  test("본인은 결과에서 빠진다", async () => {
    const all = await search("토마토");
    expect(
      all.body.some(({ id }: { id: number }) => id === FRIEND_MOCK_ME_ID),
    ).toBe(false);
  });

  test("검색어가 비어 있으면 빈 배열을 돌려준다", async () => {
    expect((await search("")).body).toEqual([]);
    expect((await search("   ")).body).toEqual([]);
  });

  test("BE처럼 검색어 앞뒤 공백을 지우지 않고 그대로 찾는다", async () => {
    expect((await search(" 김지운 ")).body).toEqual([]);
    expect((await search("Tomato Kim")).body).toEqual([
      expect.objectContaining({ id: 5 }),
    ]);
  });
});

describe("GET /api/friends (C-3)", () => {
  test("계약 형태로 최근 추가순 목록을 돌려준다", async () => {
    const { status, body } = await getJson(FRIEND_ENDPOINTS.list);

    expect(status).toBe(200);
    expect(
      friendListResponseSchema.element.strict().array().parse(body),
    ).toEqual(body);
    expect(await listIds()).toEqual([3, 2]);
  });
});

describe("POST /api/friends (C-2)", () => {
  test("추가하면 본문 없이 204를 돌려주고 목록 맨 앞에 보인다", async () => {
    const response = await addFriend({ friendId: 4 });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect(await listIds()).toEqual([4, 3, 2]);
    const { body } = await search("박멋토");
    expect(body[0].isFriend).toBe(true);
  });

  test("이미 친구여도 204로 멱등하게 처리하고 순서를 바꾸지 않는다", async () => {
    const response = await addFriend({ friendId: 2 });

    expect(response.status).toBe(204);
    expect(await listIds()).toEqual([3, 2]);
  });

  test("본인을 추가하면 CANNOT_ADD_SELF 400을 돌려준다", async () => {
    const response = await addFriend({ friendId: FRIEND_MOCK_ME_ID });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      name: FRIEND_ERROR_NAMES.cannotAddSelf,
      message: expect.any(String),
    });
  });

  test("없는 회원이면 MEMBER_NOT_FOUND 404를 돌려주고 목록을 바꾸지 않는다", async () => {
    const response = await addFriend({ friendId: 999 });

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      name: FRIEND_ERROR_NAMES.memberNotFound,
      message: expect.any(String),
    });
    expect(await listIds()).toEqual([3, 2]);
  });

  test.each([{}, { friendId: 0 }, { friendId: -1 }, { friendId: "2" }])(
    "friendId가 잘못되면(%o) VALIDATION_ERROR 400을 돌려준다",
    async (body) => {
      const response = await addFriend(body);

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        name: "VALIDATION_ERROR",
      });
    },
  );

  test("본문이 JSON이 아니면 INVALID_REQUEST_BODY 400을 돌려준다", async () => {
    const response = await fetch(apiUrl(FRIEND_ENDPOINTS.add), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-json",
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      name: "INVALID_REQUEST_BODY",
    });
  });

  test("상태 초기화 후에는 기본 목록으로 돌아간다", async () => {
    await addFriend({ friendId: 5 });

    resetFriendsMockState();

    expect(await listIds()).toEqual([3, 2]);
  });
});

describe("GET /api/friends/{memberId} (C-4)", () => {
  test("친구면 isFriend true로 계약 형태를 돌려준다", async () => {
    const { status, body } = await getJson(FRIEND_ENDPOINTS.profile(2));

    expect(status).toBe(200);
    expect(friendProfileResponseSchema.strict().parse(body)).toEqual(body);
    expect(body).toMatchObject({ id: 2, isFriend: true });
  });

  test("친구가 아니면 isFriend false, 추가 후에는 true가 된다", async () => {
    expect((await getJson(FRIEND_ENDPOINTS.profile(4))).body.isFriend).toBe(
      false,
    );

    await addFriend({ friendId: 4 });

    expect((await getJson(FRIEND_ENDPOINTS.profile(4))).body.isFriend).toBe(
      true,
    );
  });

  test("없는 회원이면 MEMBER_NOT_FOUND 404를 돌려준다", async () => {
    const { status, body } = await getJson(FRIEND_ENDPOINTS.profile(999));

    expect(status).toBe(404);
    expect(body).toMatchObject({ name: FRIEND_ERROR_NAMES.memberNotFound });
  });

  test("로그인 사용자는 auth·account 목과 같은 memberState 회원이다", async () => {
    updateMockMember({ nickname: "새 이름", handle: "new_me" });

    const { body } = await getJson(FRIEND_ENDPOINTS.profile(FRIEND_MOCK_ME_ID));

    expect(body).toMatchObject({
      id: FRIEND_MOCK_ME_ID,
      nickname: "새 이름",
      handle: "new_me",
    });
    expect((await search("new_me")).body).toEqual([]);
  });

  test("memberId가 0이면 CONSTRAINT_VIOLATION 400을 돌려준다", async () => {
    const { status, body } = await getJson(FRIEND_ENDPOINTS.profile(0));

    expect(status).toBe(400);
    expect(body).toMatchObject({ name: "CONSTRAINT_VIOLATION" });
  });

  test("프로필 핸들러가 검색 핸들러보다 앞에 와도 검색 요청을 가로채지 않는다", async () => {
    const profileHandler = friendsHandlers.at(-1);
    if (!profileHandler) {
      throw new Error("프로필 핸들러가 없다");
    }
    server.use(profileHandler);

    const { status, body } = await search("김지운");

    expect(status).toBe(200);
    expect(body).toEqual([expect.objectContaining({ id: 2, isFriend: true })]);
  });
});
