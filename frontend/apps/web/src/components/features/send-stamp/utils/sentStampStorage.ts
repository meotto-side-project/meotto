import { SENT_STAMP_STORAGE_KEY } from "../constants/storage";
import { type SentStamp, sentStampSchema } from "../schemas/sentStamp";
import type { SendStampResponse, StampKeyword } from "../schemas/stamp";

interface SaveSentStampInput extends SendStampResponse {
  receiverNickname: string;
  keywords: readonly StampKeyword[];
  message?: string;
}

// sessionStorage는 사파리 사생활 보호 모드나 웹뷰 설정에 따라 접근만으로 예외가 날 수 있어 모두 감싼다.
// 저장했으면 true를 돌려준다. false면 완료 화면이 값을 찾지 못하므로 호출한 쪽이 다른 안내를 띄운다.
export const saveSentStamp = ({
  id,
  createdAt,
  receiverNickname,
  keywords,
  message,
}: SaveSentStampInput): boolean => {
  const stamp: SentStamp = {
    id,
    receiverNickname,
    keywords: [...keywords],
    message: message === undefined || message.trim() === "" ? null : message,
    createdAt,
  };
  try {
    window.sessionStorage.setItem(
      SENT_STAMP_STORAGE_KEY(id),
      JSON.stringify(stamp),
    );
    return true;
  } catch {
    return false;
  }
};

export const readRawSentStamp = (id: number): string | null => {
  try {
    return window.sessionStorage.getItem(SENT_STAMP_STORAGE_KEY(id));
  } catch {
    return null;
  }
};

export const parseSentStamp = (raw: string, id: number): SentStamp | null => {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }
  const result = sentStampSchema.safeParse(json);
  return result.success && result.data.id === id ? result.data : null;
};

export const clearSentStamp = (id: number) => {
  try {
    window.sessionStorage.removeItem(SENT_STAMP_STORAGE_KEY(id));
  } catch {
    // 지우지 못해도 탭을 닫으면 사라지므로 이동은 그대로 진행한다.
  }
};
