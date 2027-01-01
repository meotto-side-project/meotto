import { z } from "zod";

import { listenNativeMessage } from "./listenNativeMessage";
import { isInNativeApp } from "./nativeEnvironment";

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

// 일반 브라우저에서는 다른 사이트가 창을 열어 자기 토큰을 보낼 수 있다. 받으면 로그인한 회원의 기기로
// 등록되므로 앱 안에서 온 결과만 받는다.
export const subscribePushTokenResult = (
  listener: (payload: PushTokenResultPayload) => void,
): (() => void) =>
  listenNativeMessage((data) => {
    if (!isInNativeApp()) return;
    const result = pushTokenResultSchema.safeParse(data);
    if (result.success) {
      listener(result.data.payload);
    }
  });
