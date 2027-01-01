import { SENT_STAMP_STORAGE_KEYS } from "../constants/storage";

const CONFIRMED_VALUE = "1";

// sessionStorage는 사파리 사생활 보호 모드나 웹뷰 설정에 따라 접근만으로 예외가 날 수 있어 모두 감싼다.
// 쓰지 못해도 완료 화면은 캐시로 보이므로 호출한 쪽에 실패를 알리지 않는다.
const tryWrite = (write: (storage: Storage) => void) => {
  try {
    write(window.sessionStorage);
  } catch {
    // 새로고침이나 다시 열기에서만 차이가 나므로 이동은 그대로 진행한다.
  }
};

const tryRead = (key: string): string | null => {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
};

export const saveSentStampViewKey = (id: number, viewKey: string) =>
  tryWrite((storage) =>
    storage.setItem(SENT_STAMP_STORAGE_KEYS.viewKey(id), viewKey),
  );

export const readSentStampViewKey = (id: number): string | null =>
  tryRead(SENT_STAMP_STORAGE_KEYS.viewKey(id));

// 확인한 편지는 이 탭에서 다시 열지 않으므로 viewKey도 함께 지운다.
// 용량 초과로 표시를 남기지 못해도 viewKey는 지워지도록 따로 감싼다.
export const markSentStampConfirmed = (id: number) => {
  tryWrite((storage) =>
    storage.removeItem(SENT_STAMP_STORAGE_KEYS.viewKey(id)),
  );
  tryWrite((storage) =>
    storage.setItem(SENT_STAMP_STORAGE_KEYS.confirmed(id), CONFIRMED_VALUE),
  );
};

export const isSentStampConfirmed = (id: number): boolean =>
  tryRead(SENT_STAMP_STORAGE_KEYS.confirmed(id)) !== null;
