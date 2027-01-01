import { z } from "zod";

// 키워드는 고정 10종으로 막지 않는다. 나중에 키워드가 바뀌어도 예전 편지가 열려야 한다.
export const sentStampSchema = z.object({
  id: z.number().int().positive(),
  receiverNickname: z.string(),
  keywords: z.array(z.string()),
  message: z.string().nullable(),
  createdAt: z.string(),
});

export type SentStamp = z.infer<typeof sentStampSchema>;

// 회원이 보낸 편지는 쿠키로, 비회원이 보낸 편지는 viewKey로 본인을 확인한다(C-2).
export type StampSender = "member" | "guest";
