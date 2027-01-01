import { beforeEach, describe, expect, it, test } from "vitest";

import { BOARD_ENDPOINTS } from "@/components/features/board/constants/url";
import {
  boardFriendsResponseSchema,
  boardStampDetailSchema,
  boardStampsResponseSchema,
  topKeywordsResponseSchema,
} from "@/components/features/board/schemas/board";

import { apiUrl } from "../apiUrl";
import { resetBoardMockState, setBoardMockScenario } from "./board";

beforeEach(resetBoardMockState);

const fetchStamps = async (page: number, size = 20) => {
  const response = await fetch(apiUrl(BOARD_ENDPOINTS.stamps(page, size)));
  return {
    response,
    body: boardStampsResponseSchema.parse(await response.json()),
  };
};

describe("GET /api/boards/me/stamps 목 (C-1)", () => {
  it("기본은 20개 초과로 계약 스키마를 만족한다", async () => {
    const { response, body } = await fetchStamps(0);

    expect(response.status).toBe(200);
    expect(body.totalCount).toBeGreaterThan(40);
    expect(body.content).toHaveLength(20);
    expect(body).toMatchObject({ page: 0, size: 20 });
  });

  it("마지막 판은 일부만 채워진다", async () => {
    const { body } = await fetchStamps(2);

    expect(body.content.length).toBeGreaterThan(0);
    expect(body.content.length).toBeLessThan(20);
    expect(2 * 20 + body.content.length).toBe(body.totalCount);
  });

  it("범위를 벗어난 판은 빈 목록이고 totalCount는 같다", async () => {
    const first = await fetchStamps(0);
    const { body } = await fetchStamps(9);

    expect(body.content).toEqual([]);
    expect(body.totalCount).toBe(first.body.totalCount);
  });

  it("읽음과 안 읽음이 섞여 있고 senderNickname이 null인 도장이 있다", async () => {
    const all = (
      await Promise.all([0, 1, 2].map((page) => fetchStamps(page)))
    ).flatMap(({ body }) => body.content);

    expect(all.some((stamp) => stamp.read)).toBe(true);
    expect(all.some((stamp) => !stamp.read)).toBe(true);
    expect(all.some((stamp) => stamp.senderNickname === null)).toBe(true);
    expect(new Set(all.map((stamp) => stamp.id)).size).toBe(all.length);
  });

  it("full 상태는 정확히 20개다", async () => {
    setBoardMockScenario("full");

    const { body } = await fetchStamps(0);

    expect(body.totalCount).toBe(20);
    expect(body.content).toHaveLength(20);
  });

  it("empty 상태는 도장이 없다", async () => {
    setBoardMockScenario("empty");

    const { body } = await fetchStamps(0);

    expect(body).toMatchObject({ content: [], totalCount: 0 });
  });

  it("reset하면 기본 상태로 돌아간다", async () => {
    setBoardMockScenario("empty");
    resetBoardMockState();

    const { body } = await fetchStamps(0);

    expect(body.totalCount).toBeGreaterThan(0);
  });
});

const checkIn = () =>
  fetch(apiUrl(BOARD_ENDPOINTS.checkIn), { method: "POST" });

describe("POST /api/attendance/check-in (C-6)", () => {
  test("204와 빈 본문을 준다", async () => {
    const response = await checkIn();

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });

  test("같은 날 두 번 호출해도 204다", async () => {
    const first = await checkIn();
    const second = await checkIn();

    expect([first.status, second.status]).toEqual([204, 204]);
  });
});

const fetchTopKeywords = async (path: string) => {
  const response = await fetch(apiUrl(path));
  return {
    response,
    body: topKeywordsResponseSchema.parse(await response.json()),
  };
};

describe("GET /api/boards/me/top-keywords 목 (C-3)", () => {
  it("limit개를 count 내림차순으로 준다", async () => {
    const { response, body } = await fetchTopKeywords(
      BOARD_ENDPOINTS.topKeywords(5),
    );

    expect(response.status).toBe(200);
    expect(body).toHaveLength(5);
    expect(body.map(({ count }) => count)).toEqual(
      [...body.map(({ count }) => count)].sort((a, b) => b - a),
    );
  });

  it("limit이 없으면 기본 5개다", async () => {
    const { body } = await fetchTopKeywords(BOARD_ENDPOINTS.topKeywordsPath);

    expect(body).toHaveLength(5);
  });

  it("empty 상태는 빈 배열이다", async () => {
    setBoardMockScenario("empty");

    const { body } = await fetchTopKeywords(BOARD_ENDPOINTS.topKeywords(5));

    expect(body).toEqual([]);
  });
});

const fetchDetail = (stampId: number) =>
  fetch(apiUrl(BOARD_ENDPOINTS.stampDetail(stampId)));

describe("GET /api/boards/me/stamps/{stampId} 목 (C-2)", () => {
  it("목록의 도장이면 계약 스키마를 만족하고 목록과 같은 발신자·시각이다", async () => {
    const list = await fetchStamps(0);
    const [first] = list.body.content;

    const response = await fetchDetail(first.id);
    const body = boardStampDetailSchema.parse(await response.json());

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      id: first.id,
      senderNickname: first.senderNickname,
      createdAt: first.createdAt,
    });
  });

  it("키워드 0개, 메시지 null, 발신자 null 도장이 있고 둘 다 비는 도장은 없다", async () => {
    const details = await Promise.all(
      Array.from({ length: 47 }, async (_, index) =>
        boardStampDetailSchema.parse(
          await (await fetchDetail(index + 1)).json(),
        ),
      ),
    );

    expect(details.some(({ keywords }) => keywords.length === 0)).toBe(true);
    expect(details.some(({ message }) => message === null)).toBe(true);
    expect(details.some(({ senderNickname }) => senderNickname === null)).toBe(
      true,
    );
    expect(
      details.some(
        ({ keywords, message }) => keywords.length === 0 && message === null,
      ),
    ).toBe(false);
  });

  it("없는 id와 범위 밖 id는 STAMP_NOT_FOUND 404다", async () => {
    const outOfRange = await fetchDetail(9999);
    const missing = await fetchDetail(0);

    expect(outOfRange.status).toBe(404);
    expect(await outOfRange.json()).toMatchObject({ name: "STAMP_NOT_FOUND" });
    expect(missing.status).toBe(404);
  });

  it("empty 상태에서는 모든 id가 404다", async () => {
    setBoardMockScenario("empty");

    expect((await fetchDetail(1)).status).toBe(404);
  });
});

describe("GET /api/boards/me/friends 목 (C-4)", () => {
  const fetchFriends = async () => {
    const response = await fetch(apiUrl(BOARD_ENDPOINTS.friends));
    return {
      response,
      body: boardFriendsResponseSchema.parse(await response.json()),
    };
  };

  it("기본은 30명이고 계약 스키마를 만족하며 exchangeCount 내림차순이다", async () => {
    const { response, body } = await fetchFriends();

    expect(response.status).toBe(200);
    expect(body).toHaveLength(30);
    expect(body.map(({ exchangeCount }) => exchangeCount)).toEqual(
      [...body.map(({ exchangeCount }) => exchangeCount)].sort((a, b) => b - a),
    );
  });

  it("full 상태는 소수의 친구를 주고 프로필 이미지가 null일 수 있다", async () => {
    setBoardMockScenario("full");

    const { body } = await fetchFriends();

    expect(body.length).toBeLessThan(10);
    expect(body.some(({ profileImageUrl }) => profileImageUrl === null)).toBe(
      true,
    );
  });

  it("empty 상태는 빈 배열이다", async () => {
    setBoardMockScenario("empty");

    const { body } = await fetchFriends();

    expect(body).toEqual([]);
  });
});
