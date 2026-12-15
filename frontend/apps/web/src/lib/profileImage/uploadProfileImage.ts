import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import { post } from "@/lib/api/client";

export const PROFILE_IMAGE_ENDPOINT = "/api/members/me/profile-image";

export const PROFILE_IMAGE_ERROR_NAMES = {
  invalidImage: "INVALID_IMAGE",
} as const;

export const PROFILE_IMAGE_MUTATION_KEY = ["profile-image"] as const;

export const profileImageResponseSchema = z.object({
  imageUrl: z.string(),
});

export type ProfileImageResponse = z.infer<typeof profileImageResponseSchema>;

export const uploadProfileImage = async (
  file: File,
): Promise<ProfileImageResponse> => {
  const body = new FormData();
  body.append("file", file);

  return profileImageResponseSchema.parse(
    await post<unknown>(PROFILE_IMAGE_ENDPOINT, body),
  );
};

export const useUploadProfileImageMutation = () =>
  useMutation({
    mutationKey: PROFILE_IMAGE_MUTATION_KEY,
    mutationFn: uploadProfileImage,
  });
