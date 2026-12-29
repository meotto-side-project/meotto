import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { MEMBER_ENDPOINTS } from "@/lib/member/url";
import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import { isMemberSession } from "./isMemberSession";

const member = {
  id: 1,
  nickname: "Jimini",
  handle: "jimini",
  profileImageUrl: null,
  notificationEnabled: true,
  boardPublic: true,
  sentPraiseVisibility: "ALL",
  profileCompleted: true,
};

it("내 정보 조회가 성공하면 회원이다", async () => {
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () => HttpResponse.json(member)),
  );

  await expect(isMemberSession()).resolves.toBe(true);
});

it("401이고 재발급도 실패하면 비회원이다", async () => {
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () =>
      HttpResponse.json(
        { name: "UNAUTHORIZED", message: "x" },
        { status: 401 },
      ),
    ),
    http.post(apiUrl("/api/auth/reissue"), () =>
      HttpResponse.json(
        { name: "UNAUTHORIZED", message: "x" },
        { status: 401 },
      ),
    ),
  );

  await expect(isMemberSession()).resolves.toBe(false);
});

it("서버 오류는 비회원으로 단정하지 않고 던진다", async () => {
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () =>
      HttpResponse.json({ name: "INTERNAL", message: "x" }, { status: 500 }),
    ),
  );

  await expect(isMemberSession()).rejects.toMatchObject({ status: 500 });
});

it("응답 형식이 어긋나도 비회원으로 단정하지 않고 던진다", async () => {
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () => HttpResponse.json({ id: 1 })),
  );

  await expect(isMemberSession()).rejects.toThrow();
});

it("네트워크 오류도 던진다", async () => {
  server.use(http.get(apiUrl(MEMBER_ENDPOINTS.me), () => HttpResponse.error()));

  await expect(isMemberSession()).rejects.toMatchObject({
    code: "NETWORK_ERROR",
  });
});
