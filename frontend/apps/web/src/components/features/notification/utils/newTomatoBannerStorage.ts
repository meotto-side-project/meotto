import { NEW_TOMATO_BANNER_STORAGE_KEY } from "../constants/storage";

// localStorage는 사파리 사생활 보호 모드나 웹뷰 설정에 따라 접근만으로 예외가 날 수 있어 모두 감싼다.
export const readDismissedLetterId = (memberId: number): number | null => {
  try {
    const raw = window.localStorage.getItem(
      NEW_TOMATO_BANNER_STORAGE_KEY(memberId),
    );
    if (raw === null || !/^\d+$/.test(raw)) return null;
    const id = Number(raw);
    return Number.isSafeInteger(id) ? id : null;
  } catch {
    return null;
  }
};

export const saveDismissedLetterId = (memberId: number, letterId: number) => {
  try {
    window.localStorage.setItem(
      NEW_TOMATO_BANNER_STORAGE_KEY(memberId),
      String(letterId),
    );
  } catch {
    // 저장하지 못해도 이번 화면에서는 닫힌 상태가 유지되므로 그대로 진행한다.
  }
};
