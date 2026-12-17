import { z } from "zod";

const shelfItemSchema = z.object({
  id: z.number().int(),
  displayName: z.string().nullable(),
  read: z.boolean(),
  createdAt: z.string(),
});

export const homeStatusResponseSchema = z.object({
  newLetterCount: z.number().int(),
  month: z.number().int(),
  stampCount: z.number().int(),
  shelves: z.array(shelfItemSchema),
});

export const newLetterSchema = z.object({
  id: z.number().int(),
  senderId: z.number().int().nullable(),
  displayName: z.string().nullable(),
  keywords: z.array(z.string()),
  message: z.string().nullable(),
  createdAt: z.string(),
});

export const newLettersResponseSchema = z.array(newLetterSchema);

export const readNewLettersRequestSchema = z.object({
  ids: z.array(z.number().int()),
});

export const homeGuestResponseSchema = z.object({
  receiverNickname: z.string(),
  month: z.number().int(),
  stampCount: z.number().int(),
  shelves: z.array(shelfItemSchema),
});

export type HomeShelfItem = z.infer<typeof shelfItemSchema>;
export type HomeStatusResponse = z.infer<typeof homeStatusResponseSchema>;
export type NewLetter = z.infer<typeof newLetterSchema>;
export type NewLettersResponse = z.infer<typeof newLettersResponseSchema>;
export type ReadNewLettersRequest = z.infer<typeof readNewLettersRequestSchema>;
export type HomeGuestResponse = z.infer<typeof homeGuestResponseSchema>;
