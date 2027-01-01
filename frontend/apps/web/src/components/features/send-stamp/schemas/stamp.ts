import { z } from "zod";

import { STAMP_KEYWORDS, STAMP_MAX_KEYWORDS } from "../constants/keywords";

const stampKeywordSchema = z.enum(STAMP_KEYWORDS);

const stampContentShape = {
  // stamp_keyword에 unique (stamp_id, keyword)가 있어 같은 키워드를 두 번 보내면 서버에서 실패할 수 있다.
  keywords: z
    .array(stampKeywordSchema)
    .max(STAMP_MAX_KEYWORDS)
    .refine((keywords) => new Set(keywords).size === keywords.length, {
      message: "같은 키워드는 한 번만 보낼 수 있습니다",
    }),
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
  // 비회원 전송에만 값이 있고, 회원 전송이면 서버가 null을 그대로 내려 준다.
  viewKey: z.string().nullable(),
});

export type MemberSendStampRequest = z.infer<
  typeof memberSendStampRequestSchema
>;
export type GuestSendStampRequest = z.infer<typeof guestSendStampRequestSchema>;
export type SendStampRequest = z.infer<typeof sendStampRequestSchema>;
export type SendStampResponse = z.infer<typeof sendStampResponseSchema>;
