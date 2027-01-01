import { z } from "zod";

export const registerFcmTokenRequestSchema = z.object({
  fcmToken: z.string().nullable(),
});

export type RegisterFcmTokenRequest = z.infer<
  typeof registerFcmTokenRequestSchema
>;
