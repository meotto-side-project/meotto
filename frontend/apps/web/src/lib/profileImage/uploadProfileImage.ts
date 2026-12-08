import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import { networkError, parseError } from "@/lib/api/parseError";

export const PROFILE_IMAGE_ENDPOINT = "/api/members/me/profile-image";

export const PROFILE_IMAGE_ERROR_NAMES = {
  invalidImage: "INVALID_IMAGE",
} as const;

export const PROFILE_IMAGE_MUTATION_KEY = ["profile-image"] as const;

export const profileImageResponseSchema = z.object({
  imageUrl: z.string(),
});

export type ProfileImageResponse = z.infer<typeof profileImageResponseSchema>;

// lib/api/client는 JSON 본문만 보내므로 multipart 업로드는 여기서 fetch를 직접 쓴다.
// Content-Type은 브라우저가 boundary와 함께 채우도록 지정하지 않는다.
export const uploadProfileImage = async (
  file: File,
): Promise<ProfileImageResponse> => {
  const body = new FormData();
  body.append("file", file);

  let response: Response;
  try {
    response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL ?? ""}${PROFILE_IMAGE_ENDPOINT}`,
      { method: "POST", body, credentials: "include" },
    );
  } catch {
    throw networkError();
  }

  if (!response.ok) {
    throw await parseError(response);
  }

  return profileImageResponseSchema.parse(await response.json());
};

export const useUploadProfileImageMutation = () =>
  useMutation({
    mutationKey: PROFILE_IMAGE_MUTATION_KEY,
    mutationFn: uploadProfileImage,
  });
