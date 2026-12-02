import type { SentPraiseVisibility } from "../../schemas/account";

export const SERVICE_SETTINGS_TITLE = "서비스 설정";

export const SETTING_LABELS = {
  notificationEnabled: "칭찬 알림",
  boardPublic: "내 칭찬판 공개",
  sentPraiseVisibility: "보낸 칭찬 공개",
} as const;

export const SENT_PRAISE_VISIBILITY_OPTIONS = [
  { value: "ALL", label: "전체" },
  { value: "NAME_ONLY", label: "이름만" },
  { value: "PRIVATE", label: "비공개" },
] as const satisfies readonly {
  value: SentPraiseVisibility;
  label: string;
}[];

export const DEFAULT_SENT_PRAISE_VISIBILITY: SentPraiseVisibility = "ALL";

// Spec과 Figma에 문구가 없어 임시로 둔 문구다. 디자인이 정해지면 바꾼다.
export const SETTINGS_SAVE_ERROR_MESSAGE =
  "설정을 저장하지 못했어요. 다시 시도해 주세요.";
export const SETTINGS_LOAD_ERROR_MESSAGE = "설정을 불러오지 못했어요.";
