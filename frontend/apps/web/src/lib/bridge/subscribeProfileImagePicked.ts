import { z } from "zod";

import { listenNativeMessage } from "./listenNativeMessage";

const profileImagePickedSchema = z.object({
  type: z.literal("PROFILE_IMAGE_PICKED"),
  payload: z.discriminatedUnion("status", [
    z.object({
      status: z.literal("picked"),
      mimeType: z.string(),
      base64: z.string(),
    }),
    z.object({ status: z.literal("cancelled") }),
    z.object({ status: z.literal("denied") }),
    z.object({ status: z.literal("error") }),
  ]),
});

export type ProfileImagePickedPayload = z.infer<
  typeof profileImagePickedSchema
>["payload"];

export const subscribeProfileImagePicked = (
  listener: (payload: ProfileImagePickedPayload) => void,
): (() => void) =>
  listenNativeMessage((data) => {
    const result = profileImagePickedSchema.safeParse(data);
    if (result.success) {
      listener(result.data.payload);
    }
  });
