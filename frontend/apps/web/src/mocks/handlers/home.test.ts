import { beforeEach, describe, expect, test } from "vitest";

import { HOME_ENDPOINTS } from "@/components/features/home/constants/url";
import { newLettersResponseSchema } from "@/components/features/home/schemas/home";

import { apiUrl } from "../apiUrl";
import { resetHomeMockState } from "./home";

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

beforeEach(() => {
  resetHomeMockState();
});

describe("GET /api/home/new-letters (C-2)", () => {
  test("계약 모양의 편지 목록을 준다", async () => {
    const { status, body } = await getLetters();

    expect(status).toBe(200);
    expect(newLettersResponseSchema.parse(body)).toEqual(body);
    expect(body.length).toBeGreaterThan(1);
  });

  test("비회원 발신 편지는 senderId와 displayName이 null이다", async () => {
    const { body } = await getLetters();

    expect(body).toContainEqual(
      expect.objectContaining({ senderId: null, displayName: null }),
    );
  });
});

describe("POST /api/home/new-letters/read (C-3)", () => {
  test("204를 주고 읽은 편지는 목록에서 빠진다", async () => {
    const response = await readLetters({ ids: [1] });
    const { body } = await getLetters();

    expect(response.status).toBe(204);
    expect(body.map((letter: { id: number }) => letter.id)).toEqual([2, 3]);
  });

  test("없는 id와 이미 읽은 id는 무시한다", async () => {
    await readLetters({ ids: [1] });
    const response = await readLetters({ ids: [1, 999] });
    const { body } = await getLetters();

    expect(response.status).toBe(204);
    expect(body).toHaveLength(2);
  });

  test("요청에 없는 편지는 읽음 처리되지 않는다", async () => {
    await readLetters({ ids: [2] });
    const { body } = await getLetters();

    expect(body.map((letter: { id: number }) => letter.id)).toEqual([1, 3]);
  });

  test("ids가 없으면 400이다", async () => {
    const response = await readLetters({});

    expect(response.status).toBe(400);
  });
});
