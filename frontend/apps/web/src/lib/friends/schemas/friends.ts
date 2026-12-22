import { z } from "zod";

// Swagger는 string이지만 member 테이블의 handle·profileImageUrl은 NULL 허용이고,
// BE 검색(C-1)·친구 추가(C-2)·단일 조회(C-4)가 가입 미완료 회원을 걸러내지 않아
// 검색·목록(C-3)·단일 조회 모두 null이 올 수 있다. MEO-117 반영 후 string으로 되돌린다.
const friendMemberSchema = z.object({
  id: z.number().int(),
  nickname: z.string(),
  handle: z.string().nullable(),
  profileImageUrl: z.string().nullable(),
});

export const friendSearchItemSchema = friendMemberSchema.extend({
  isFriend: z.boolean(),
});

export const friendSearchResponseSchema = z.array(friendSearchItemSchema);

export const friendListItemSchema = friendMemberSchema;

export const friendListResponseSchema = z.array(friendListItemSchema);

export const friendProfileResponseSchema = friendMemberSchema.extend({
  isFriend: z.boolean(),
});

export const addFriendRequestSchema = z.object({
  friendId: z.number().int().positive(),
});

export type FriendSearchItem = z.infer<typeof friendSearchItemSchema>;
export type FriendSearchResponse = z.infer<typeof friendSearchResponseSchema>;
export type FriendListItem = z.infer<typeof friendListItemSchema>;
export type FriendListResponse = z.infer<typeof friendListResponseSchema>;
export type FriendProfileResponse = z.infer<typeof friendProfileResponseSchema>;
export type AddFriendRequest = z.infer<typeof addFriendRequestSchema>;
