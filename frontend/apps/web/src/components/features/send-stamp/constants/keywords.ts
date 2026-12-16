// 고정 키워드 10종(Spec F-21). 서버도 같은 값만 허용한다(INVALID_KEYWORD).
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

export const STAMP_MAX_KEYWORDS = STAMP_KEYWORDS.length;
