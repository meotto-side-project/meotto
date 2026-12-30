import { z } from "zod";

import {
  type NotificationPath,
  WEB_PATH,
} from "@/components/features/webview/constants/paths";

// FCM data 값은 문자열로만 오므로 숫자 문자열도 받는다.
const stampIdSchema = z.union([
  z.number().int().positive(),
  z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.number().int().positive()),
]);

const notificationDataSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("stamp"), stampId: stampIdSchema }),
  z.object({ type: z.literal("home") }),
]);

export function resolveNotificationPath(
  data: unknown,
): NotificationPath | null {
  const result = notificationDataSchema.safeParse(data);
  if (!result.success) {
    return null;
  }
  switch (result.data.type) {
    case "stamp":
      return `${WEB_PATH.newLetters}?stampId=${result.data.stampId}`;
    case "home":
      return WEB_PATH.home;
  }
}

export function resolveFirstNotificationPath(
  candidates: readonly unknown[],
): NotificationPath | null {
  for (const data of candidates) {
    const path = resolveNotificationPath(data);
    if (path) {
      return path;
    }
  }
  return null;
}
