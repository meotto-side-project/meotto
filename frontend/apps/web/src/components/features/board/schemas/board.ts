import { z } from "zod";

const pageResponseSchema = <T extends z.ZodType>(content: T) =>
  z.object({
    content: z.array(content),
    totalCount: z.number().int(),
    page: z.number().int(),
    size: z.number().int(),
  });

export const boardStampSchema = z.object({
  id: z.number().int(),
  senderNickname: z.string().nullable(),
  read: z.boolean(),
  createdAt: z.string(),
});

export const boardStampsResponseSchema = pageResponseSchema(boardStampSchema);

export const boardStampDetailSchema = z.object({
  id: z.number().int(),
  senderNickname: z.string().nullable(),
  keywords: z.array(z.string()),
  message: z.string().nullable(),
  createdAt: z.string(),
});

export const topKeywordSchema = z.object({
  keyword: z.string(),
  count: z.number().int(),
});

export const topKeywordsResponseSchema = z.array(topKeywordSchema);

export const boardFriendSchema = z.object({
  friendId: z.number().int(),
  nickname: z.string(),
  profileImageUrl: z.string().nullable(),
  exchangeCount: z.number().int(),
});

export const boardFriendsResponseSchema = z.array(boardFriendSchema);

export const badgeSchema = z.object({
  badgeType: z.string(),
  acquired: z.boolean(),
});

export const badgesResponseSchema = z.array(badgeSchema);

export type BoardStamp = z.infer<typeof boardStampSchema>;
export type BoardStampsResponse = z.infer<typeof boardStampsResponseSchema>;
export type BoardStampDetail = z.infer<typeof boardStampDetailSchema>;
export type TopKeyword = z.infer<typeof topKeywordSchema>;
export type TopKeywordsResponse = z.infer<typeof topKeywordsResponseSchema>;
export type BoardFriend = z.infer<typeof boardFriendSchema>;
export type BoardFriendsResponse = z.infer<typeof boardFriendsResponseSchema>;
export type Badge = z.infer<typeof badgeSchema>;
export type BadgesResponse = z.infer<typeof badgesResponseSchema>;
