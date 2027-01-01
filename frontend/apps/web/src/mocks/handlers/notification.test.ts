import { describe, expect, it } from "vitest";

import { NOTIFICATION_ENDPOINTS } from "@/components/features/notification/constants/url";

import { apiUrl } from "../apiUrl";

const postFcmToken = (body: string) =>
  fetch(apiUrl(NOTIFICATION_ENDPOINTS.fcmToken), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });

describe("POST /api/notifications/fcm-token 목", () => {
  it.each([{ fcmToken: "token-1" }, { fcmToken: null }])(
    "계약 형식이면 204를 돌려준다: %j",
    async (body) => {
      const response = await postFcmToken(JSON.stringify(body));

      expect(response.status).toBe(204);
    },
  );

  it.each([JSON.stringify({}), JSON.stringify({ fcmToken: 1 }), "not json"])(
    "형식이 틀리면 VALIDATION_ERROR 400을 돌려준다: %s",
    async (body) => {
      const response = await postFcmToken(body);

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        name: "VALIDATION_ERROR",
      });
    },
  );
});

describe("DELETE /api/notifications/fcm-token 목", () => {
  it("여러 번 불러도 204를 돌려준다", async () => {
    for (let i = 0; i < 2; i += 1) {
      const response = await fetch(apiUrl(NOTIFICATION_ENDPOINTS.fcmToken), {
        method: "DELETE",
      });

      expect(response.status).toBe(204);
    }
  });
});
