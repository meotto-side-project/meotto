import { z } from "zod";

export const sentPraiseVisibilitySchema = z.enum([
  "ALL",
  "NAME_ONLY",
  "PRIVATE",
]);

// handle, profileImageUrl, notificationEnabled, boardPublic은 member 테이블에서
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

export type SentPraiseVisibility = z.infer<typeof sentPraiseVisibilitySchema>;
export type MemberResponse = z.infer<typeof memberResponseSchema>;
