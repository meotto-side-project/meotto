import type { SentStamp } from "../schemas/sentStamp";
import type { SendStampRequest, SendStampResponse } from "../schemas/stamp";

// 전송 직후 완료 화면이 조회 없이 보여 줄 값. 새로고침 뒤 서버 조회 결과와 달라지지 않도록
// 서버가 저장하는 방식(앞뒤 공백 제거, 비면 null)에 맞춘다.
export const toSentStamp = (
  { id, createdAt }: SendStampResponse,
  { keywords, message }: SendStampRequest,
  receiverNickname: string,
): SentStamp => ({
  id,
  receiverNickname,
  keywords,
  message: message?.trim() || null,
  createdAt,
});
