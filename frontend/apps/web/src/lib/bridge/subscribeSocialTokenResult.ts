import { z } from "zod";

import { listenNativeMessage } from "./listenNativeMessage";

const socialProviderSchema = z.enum(["kakao", "apple", "naver"]);

const socialTokenResultSchema = z.object({
  type: z.literal("SOCIAL_TOKEN_RESULT"),
  payload: z.discriminatedUnion("status", [
    z.object({
      provider: socialProviderSchema,
      status: z.literal("success"),
      token: z.string(),
    }),
    z.object({
      provider: socialProviderSchema,
      status: z.literal("cancelled"),
    }),
    z.object({
      provider: socialProviderSchema,
      status: z.literal("unavailable"),
    }),
    z.object({ provider: socialProviderSchema, status: z.literal("error") }),
  ]),
});

export type SocialTokenProvider = z.infer<typeof socialProviderSchema>;

export type SocialTokenResultPayload = z.infer<
  typeof socialTokenResultSchema
>["payload"];

export const subscribeSocialTokenResult = (
  provider: SocialTokenProvider,
  listener: (payload: SocialTokenResultPayload) => void,
): (() => void) =>
  listenNativeMessage((data) => {
    const result = socialTokenResultSchema.safeParse(data);
    if (result.success && result.data.payload.provider === provider) {
      listener(result.data.payload);
    }
  });
