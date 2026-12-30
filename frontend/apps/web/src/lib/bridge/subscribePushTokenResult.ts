import { z } from "zod";

import { listenNativeMessage } from "./listenNativeMessage";

const pushTokenResultSchema = z.object({
  type: z.literal("PUSH_TOKEN_RESULT"),
  payload: z.discriminatedUnion("status", [
    z.object({ status: z.literal("granted"), token: z.string() }),
    z.object({ status: z.literal("denied") }),
    z.object({ status: z.literal("unavailable") }),
  ]),
});

export type PushTokenResultPayload = z.infer<
  typeof pushTokenResultSchema
>["payload"];

export const subscribePushTokenResult = (
  listener: (payload: PushTokenResultPayload) => void,
): (() => void) =>
  listenNativeMessage((data) => {
    const result = pushTokenResultSchema.safeParse(data);
    if (result.success) {
      listener(result.data.payload);
    }
  });
