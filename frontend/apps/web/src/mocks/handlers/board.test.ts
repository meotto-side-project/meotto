import { beforeEach, describe, expect, it } from "vitest";

import { BOARD_ENDPOINTS } from "@/components/features/board/constants/url";
import { topKeywordsResponseSchema } from "@/components/features/board/schemas/board";

import { apiUrl } from "../apiUrl";
import { resetBoardMockState, setBoardMockScenario } from "./board";

beforeEach(resetBoardMockState);

const fetchTopKeywords = async (path: string) => {
  const response = await fetch(apiUrl(path));
  return {
    response,
    body: topKeywordsResponseSchema.parse(await response.json()),
  };
};

describe("GET /api/boards/me/top-keywords 목", () => {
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
