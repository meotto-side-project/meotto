export const MESSAGE_MAX_LENGTH = 200;

export const LONG_PRESS_DURATION_MS = 1000;

// 손을 뗀 뒤 브라우저가 click을 보내기까지의 여유. 해제 click이 끝내 오지 않아도 다음 클릭을 막지 않게 한다.
export const RELEASE_CLICK_WINDOW_MS = 300;

// 서버 StampKeyword enum 라벨과 같은 순서·표기를 유지한다.
export const STAMP_KEYWORDS = [
  "다정해요",
  "재미있어요",
  "믿음직해요",
  "따뜻해요",
  "공감을 잘해요",
  "센스있어요",
  "멋있어요",
  "꾸준해요",
  "생각이 깊어요",
  "귀여워요",
] as const;

export type StampKeyword = (typeof STAMP_KEYWORDS)[number];
