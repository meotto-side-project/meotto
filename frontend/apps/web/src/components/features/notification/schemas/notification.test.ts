import { expect, it } from "vitest";

import { registerFcmTokenRequestSchema } from "./notification";

it.each([{ fcmToken: "token-1" }, { fcmToken: null }])(
  "계약 형식의 요청을 통과시킨다: %j",
  (request) => {
    expect(registerFcmTokenRequestSchema.safeParse(request).success).toBe(true);
  },
);

it.each([{}, { fcmToken: 1 }, { fcmToken: undefined }, null])(
  "계약과 다른 요청은 거부한다: %j",
  (request) => {
    expect(registerFcmTokenRequestSchema.safeParse(request).success).toBe(
      false,
    );
  },
);
