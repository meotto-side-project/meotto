import { http, HttpResponse } from "msw";

import { NOTIFICATION_ENDPOINTS } from "@/components/features/notification/constants/url";
import { registerFcmTokenRequestSchema } from "@/components/features/notification/schemas/notification";

import { apiUrl } from "../apiUrl";

export const notificationHandlers = [
  http.post(apiUrl(NOTIFICATION_ENDPOINTS.fcmToken), async ({ request }) => {
    const json: unknown = await request.json().catch(() => undefined);
    if (!registerFcmTokenRequestSchema.safeParse(json).success) {
      return HttpResponse.json(
        { name: "VALIDATION_ERROR", message: "요청 형식이 올바르지 않습니다." },
        { status: 400 },
      );
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.delete(
    apiUrl(NOTIFICATION_ENDPOINTS.fcmToken),
    () => new HttpResponse(null, { status: 204 }),
  ),
];
