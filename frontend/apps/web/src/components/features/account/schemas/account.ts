import { z } from "zod";

import {
  type SentPraiseVisibility,
  sentPraiseVisibilitySchema,
} from "@/lib/member/schemas";

const NICKNAME_PATTERN = /^[가-힣A-Za-z0-9 ]{2,10}$/;

export const nicknameSchema = z.string().regex(NICKNAME_PATTERN);

export const updateProfileRequestSchema = z.object({
  nickname: nicknameSchema.optional(),
  profileImageUrl: z.string().optional(),
});

export const updateSettingsRequestSchema = z.object({
  notificationEnabled: z.boolean().optional(),
  boardPublic: z.boolean().optional(),
});

export const updateSentPraiseVisibilityRequestSchema = z.object({
  visibility: sentPraiseVisibilitySchema,
});

export const shareLinkResponseSchema = z.object({
  url: z.string(),
});

export { type SentPraiseVisibility, sentPraiseVisibilitySchema };
export type UpdateProfileRequest = z.infer<typeof updateProfileRequestSchema>;
export type UpdateSettingsRequest = z.infer<typeof updateSettingsRequestSchema>;
export type UpdateSentPraiseVisibilityRequest = z.infer<
  typeof updateSentPraiseVisibilityRequestSchema
>;
export type ShareLinkResponse = z.infer<typeof shareLinkResponseSchema>;
