import { z } from "zod";

const NICKNAME_PATTERN = /^[가-힣A-Za-z0-9 ]{2,10}$/;

export const nicknameSchema = z.string().regex(NICKNAME_PATTERN);

export const sentPraiseVisibilitySchema = z.enum([
  "ALL",
  "NAME_ONLY",
  "PRIVATE",
]);

// handle·profileImageUrl·notificationEnabled·boardPublic은 member 테이블에서
// NULL 허용 컬럼이고 MemberResponse가 값을 그대로 내보내므로 null이 올 수 있다.
export const memberResponseSchema = z.object({
  id: z.number().int(),
  nickname: z.string(),
  handle: z.string().nullable(),
  profileImageUrl: z.string().nullable(),
  notificationEnabled: z.boolean().nullable(),
  boardPublic: z.boolean().nullable(),
  sentPraiseVisibility: sentPraiseVisibilitySchema,
  profileCompleted: z.boolean(),
});

export const updateProfileRequestSchema = z.object({
  nickname: nicknameSchema.optional(),
  profileImageUrl: z.string().optional(),
});

export const profileImageUploadResponseSchema = z.object({
  imageUrl: z.string(),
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

export type SentPraiseVisibility = z.infer<typeof sentPraiseVisibilitySchema>;
export type MemberResponse = z.infer<typeof memberResponseSchema>;
export type UpdateProfileRequest = z.infer<typeof updateProfileRequestSchema>;
export type ProfileImageUploadResponse = z.infer<
  typeof profileImageUploadResponseSchema
>;
export type UpdateSettingsRequest = z.infer<typeof updateSettingsRequestSchema>;
export type UpdateSentPraiseVisibilityRequest = z.infer<
  typeof updateSentPraiseVisibilityRequestSchema
>;
export type ShareLinkResponse = z.infer<typeof shareLinkResponseSchema>;
