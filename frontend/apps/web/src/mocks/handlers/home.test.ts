import { beforeEach, describe, expect, it } from "vitest";

import { HOME_ENDPOINTS } from "@/components/features/home/constants/url";
import {
  homeGuestResponseSchema,
  homeStatusResponseSchema,
  newLettersResponseSchema,
} from "@/components/features/home/schemas/home";
import { SHARE_LINK_ERROR_NAMES } from "@/components/features/share-link/constants/errorNames";

import { apiUrl } from "../apiUrl";
import { resetHomeMockState, setHomeMockScenario } from "./home";
import { SHARE_LINK_MOCK_TOKENS } from "./shareLink";

beforeEach(resetHomeMockState);

const fetchStatus = async () => {
  const response = await fetch(apiUrl(HOME_ENDPOINTS.status));
  return {
    response,
    body: homeStatusResponseSchema.parse(await response.json()),
  };
};

describe("GET /api/home 목", () => {
  it("기본은 이번 달 박스 상태로 계약 스키마를 만족한다", async () => {
    const { response, body } = await fetchStatus();

    expect(response.status).toBe(200);
    expect(body.newLetterCount).toBe(0);
    expect(body.month).toBe(new Date().getMonth() + 1);
    expect(body.stampCount).toBe(body.shelves.length);
    expect(body.stampCount).toBeGreaterThan(3);
    expect(body.shelves.some((shelf) => shelf.displayName === null)).toBe(true);
  });

  it("newLetter 상태는 새 편지 수가 0보다 크다", async () => {
    setHomeMockScenario("newLetter");

    const { body } = await fetchStatus();

    expect(body.newLetterCount).toBeGreaterThan(0);
  });

  it("many 상태는 선반이 4단 이상 되도록 도장이 10개 넘게 있다", async () => {
    setHomeMockScenario("many");

    const { body } = await fetchStatus();

    expect(body.newLetterCount).toBe(0);
    expect(body.stampCount).toBe(body.shelves.length);
    expect(body.stampCount).toBeGreaterThan(10);
    expect(new Set(body.shelves.map((shelf) => shelf.id)).size).toBe(
      body.shelves.length,
    );
  });

  it("empty 상태는 새 편지와 도장이 없다", async () => {
    setHomeMockScenario("empty");

    const { body } = await fetchStatus();

    expect(body).toMatchObject({
      newLetterCount: 0,
      stampCount: 0,
      shelves: [],
    });
  });

  it("reset하면 기본 상태로 돌아간다", async () => {
    setHomeMockScenario("empty");
    resetHomeMockState();

    const { body } = await fetchStatus();

    expect(body.stampCount).toBeGreaterThan(0);
  });
});

const getLetters = async () => {
  const response = await fetch(apiUrl(HOME_ENDPOINTS.newLetters));
  return { status: response.status, body: await response.json() };
};

const readLetters = (body: unknown) =>
  fetch(apiUrl(HOME_ENDPOINTS.readNewLetters), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

describe("GET /api/home/new-letters (C-2)", () => {
  it("계약 모양의 편지 목록을 준다", async () => {
    const { status, body } = await getLetters();

    expect(status).toBe(200);
    expect(newLettersResponseSchema.parse(body)).toEqual(body);
    expect(body.length).toBeGreaterThan(1);
  });

  it("비회원 발신 편지는 senderId와 displayName이 null이다", async () => {
    const { body } = await getLetters();

    expect(body).toContainEqual(
      expect.objectContaining({ senderId: null, displayName: null }),
    );
  });
});

describe("POST /api/home/new-letters/read (C-3)", () => {
  it("204를 주고 읽은 편지는 목록에서 빠진다", async () => {
    const response = await readLetters({ ids: [1] });
    const { body } = await getLetters();

    expect(response.status).toBe(204);
    expect(body.map((letter: { id: number }) => letter.id)).toEqual([2, 3]);
  });

  it("없는 id와 이미 읽은 id는 무시한다", async () => {
    await readLetters({ ids: [1] });
    const response = await readLetters({ ids: [1, 999] });
    const { body } = await getLetters();

    expect(response.status).toBe(204);
    expect(body).toHaveLength(2);
  });

  it("요청에 없는 편지는 읽음 처리되지 않는다", async () => {
    await readLetters({ ids: [2] });
    const { body } = await getLetters();

    expect(body.map((letter: { id: number }) => letter.id)).toEqual([1, 3]);
  });

  it("ids가 없으면 400이다", async () => {
    const response = await readLetters({});

    expect(response.status).toBe(400);
  });
});

const getGuest = async (token: string) => {
  const response = await fetch(apiUrl(HOME_ENDPOINTS.guest(token)));
  return { status: response.status, body: await response.json() };
};

describe("GET /api/home/guest 목", () => {
  it("유효한 토큰이면 200과 계약 모양의 박스를 준다", async () => {
    const { status, body } = await getGuest(SHARE_LINK_MOCK_TOKENS.valid);

    expect(status).toBe(200);
    expect(homeGuestResponseSchema.strict().parse(body)).toEqual(body);
    expect(body).toMatchObject({
      receiverNickname: "Jimini",
      month: 10,
      stampCount: 8,
    });
    expect(body.shelves).toHaveLength(body.stampCount);
    expect(
      body.shelves.some((s: { displayName: string | null }) => !s.displayName),
    ).toBe(true);
  });

  it("탈퇴한 회원의 토큰이면 SHARE_LINK_INVALID 410", async () => {
    const { status, body } = await getGuest(SHARE_LINK_MOCK_TOKENS.withdrawn);

    expect(status).toBe(410);
    expect(body.name).toBe(SHARE_LINK_ERROR_NAMES.invalid);
  });

  it("없는 토큰이면 SHARE_LINK_NOT_FOUND 404", async () => {
    const { status, body } = await getGuest("unknown");

    expect(status).toBe(404);
    expect(body.name).toBe(SHARE_LINK_ERROR_NAMES.notFound);
  });

  it("token 쿼리가 없으면 404", async () => {
    const response = await fetch(apiUrl(HOME_ENDPOINTS.guestPath));

    expect(response.status).toBe(404);
  });
});
