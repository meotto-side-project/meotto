import { describe, expect, it } from "vitest";

import { NOTIFICATION_ENDPOINTS } from "./url";

describe("NOTIFICATION_ENDPOINTS", () => {
  it("FCM 토큰 경로를 반환한다", () => {
    expect(NOTIFICATION_ENDPOINTS.fcmToken).toBe(
      "/api/notifications/fcm-token",
    );
  });
});
