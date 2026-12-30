import { z } from "zod";

import { stampKeywordSchema } from "./stamp";

// 전달 완료 화면이 보여 줄 값. 서버 단건 조회 계약이 정해지기 전까지 sessionStorage에 담아 둔다.
export const sentStampSchema = z.object({
  id: z.number().int().positive(),
  receiverNickname: z.string(),
  keywords: z.array(stampKeywordSchema),
  message: z.string().nullable(),
  createdAt: z.string(),
});

export type SentStamp = z.infer<typeof sentStampSchema>;
