import type { TextStyle } from "react-native";

// 값의 기준은 docs/specs/design-system.md 타이포 표.
// RN letterSpacing은 em 단위가 없어 자간 -1%를 글자 크기에 곱해 px로 바꾼다.
const LETTER_SPACING_RATIO = -0.01;

export const fontWeight = {
  regular: "400",
  medium: "500",
} as const satisfies Record<string, TextStyle["fontWeight"]>;

const textStyle = (fontSize: number, lineHeight?: number): TextStyle => ({
  fontSize,
  letterSpacing: fontSize * LETTER_SPACING_RATIO,
  ...(lineHeight === undefined ? {} : { lineHeight }),
});

export const typography = {
  display: textStyle(56),
  h1: textStyle(32),
  h2: textStyle(24),
  h3: textStyle(20),
  bodyL: textStyle(20),
  bodyM: textStyle(16, 30),
  bodyS: textStyle(14),
  title: textStyle(16, 30),
  buttonL: textStyle(18, 30),
  buttonM: textStyle(16, 30),
  label: textStyle(14),
  caption: textStyle(13),
  nav: textStyle(12),
} as const satisfies Record<string, TextStyle>;
