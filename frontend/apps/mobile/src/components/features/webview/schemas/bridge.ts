import { z } from "zod";

import { BRIDGE_MESSAGE_TYPE } from "@/components/features/webview/constants/messages";

export const SOCIAL_PROVIDERS = ["kakao", "apple", "naver"] as const;

export const socialProviderSchema = z.enum(SOCIAL_PROVIDERS);

export type SocialProvider = z.infer<typeof socialProviderSchema>;

export const incomingBridgeMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal(BRIDGE_MESSAGE_TYPE.authLoginSuccess) }),
  z.object({ type: z.literal(BRIDGE_MESSAGE_TYPE.authLogout) }),
  z.object({ type: z.literal(BRIDGE_MESSAGE_TYPE.pickProfileImage) }),
  z.object({ type: z.literal(BRIDGE_MESSAGE_TYPE.requestPushToken) }),
  z.object({
    type: z.literal(BRIDGE_MESSAGE_TYPE.requestSocialToken),
    payload: z.object({ provider: socialProviderSchema }),
  }),
]);

export type IncomingBridgeMessage = z.infer<typeof incomingBridgeMessageSchema>;

export type ProfileImagePickedPayload =
  | { status: "picked"; mimeType: "image/jpeg"; base64: string }
  | { status: "cancelled" }
  | { status: "denied" }
  | { status: "error" };

export type SocialTokenResultPayload =
  | { provider: SocialProvider; status: "success"; token: string }
  | {
      provider: SocialProvider;
      status: "cancelled" | "unavailable" | "error";
    };

export type PushTokenResultPayload =
  | { status: "granted"; token: string }
  | { status: "denied" }
  | { status: "unavailable" };

export type OutgoingBridgeMessage =
  | {
      type: typeof BRIDGE_MESSAGE_TYPE.authState;
      payload: { loggedIn: boolean };
    }
  | {
      type: typeof BRIDGE_MESSAGE_TYPE.profileImagePicked;
      payload: ProfileImagePickedPayload;
    }
  | {
      type: typeof BRIDGE_MESSAGE_TYPE.socialTokenResult;
      payload: SocialTokenResultPayload;
    }
  | {
      type: typeof BRIDGE_MESSAGE_TYPE.pushTokenResult;
      payload: PushTokenResultPayload;
    };

export function parseIncomingBridgeMessage(
  data: string,
): IncomingBridgeMessage | null {
  let json: unknown;
  try {
    json = JSON.parse(data);
  } catch {
    return null;
  }

  const result = incomingBridgeMessageSchema.safeParse(json);
  return result.success ? result.data : null;
}

export function serializeOutgoingBridgeMessage(
  message: OutgoingBridgeMessage,
): string {
  return JSON.stringify(message);
}
