import { z } from "zod";

import { STAMP_KEYWORDS, STAMP_MAX_KEYWORDS } from "../constants/keywords";

export const stampKeywordSchema = z.enum(STAMP_KEYWORDS);

const stampContentShape = {
  keywords: z.array(stampKeywordSchema).max(STAMP_MAX_KEYWORDS),
  message: z.string().optional(),
};

// 회원은 receiverId, 비회원은 shareLinkToken. 정확히 하나만 보낸다(Plan C-1).
// 다른 쪽 키가 있으면 strict가 거부하므로 둘 다 보내는 요청도 걸러진다.
export const memberSendStampRequestSchema = z.strictObject({
  ...stampContentShape,
  receiverId: z.number().int().positive(),
});

export const guestSendStampRequestSchema = z.strictObject({
  ...stampContentShape,
  shareLinkToken: z.string().min(1),
});

export const sendStampRequestSchema = z.union([
  memberSendStampRequestSchema,
  guestSendStampRequestSchema,
]);

// createdAt은 BE LocalDateTime이라 오프셋이 없을 수 있어 문자열로만 검증한다.
export const sendStampResponseSchema = z.object({
  id: z.number().int(),
  createdAt: z.string(),
});

export type StampKeyword = z.infer<typeof stampKeywordSchema>;
export type MemberSendStampRequest = z.infer<
  typeof memberSendStampRequestSchema
>;
export type GuestSendStampRequest = z.infer<typeof guestSendStampRequestSchema>;
export type SendStampRequest = z.infer<typeof sendStampRequestSchema>;
export type SendStampResponse = z.infer<typeof sendStampResponseSchema>;
