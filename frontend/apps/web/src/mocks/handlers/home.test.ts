import { beforeEach, describe, expect, it } from "vitest";

import { HOME_ENDPOINTS } from "@/components/features/home/constants/url";
import {
  homeGuestResponseSchema,
  homeStatusResponseSchema,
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
