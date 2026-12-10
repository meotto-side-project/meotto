"use client";

import Toast from "@/components/ui/Toast/Toast";
import { useToast } from "@/components/ui/Toast/useToast";

import { useMeQuery } from "../../../queries/useMeQuery";
import {
  DEFAULT_SENT_PRAISE_VISIBILITY,
  SENT_PRAISE_VISIBILITY_OPTIONS,
  SERVICE_SETTINGS_TITLE,
  SETTING_LABELS,
  SETTINGS_LOAD_ERROR_MESSAGE,
  SETTINGS_SAVE_ERROR_MESSAGE,
} from "../../constants/settings";
import { useUpdateSentPraiseVisibilityMutation } from "../../queries/useUpdateSentPraiseVisibilityMutation";
import {
  type SettingField,
  useUpdateSettingsMutation,
} from "../../queries/useUpdateSettingsMutation";
import SettingSegmentRow from "../SettingSegmentRow/SettingSegmentRow";
import SettingsSection from "../SettingsSection/SettingsSection";
import SettingToggleRow from "../SettingToggleRow/SettingToggleRow";

const TOGGLE_FIELDS = [
  "notificationEnabled",
  "boardPublic",
] as const satisfies readonly SettingField[];

const ServiceSettings = () => {
  const { data: me, isPending, isError } = useMeQuery();
  const mutations = {
    notificationEnabled: useUpdateSettingsMutation(),
    boardPublic: useUpdateSettingsMutation(),
  } satisfies Record<SettingField, unknown>;
  const visibilityMutation = useUpdateSentPraiseVisibilityMutation();
  const { message: toastMessage, showToast } = useToast();
  const showSaveError = () => showToast(SETTINGS_SAVE_ERROR_MESSAGE);

  // 재조회가 실패해도 TanStack Query는 기존 data를 남기므로, 보여 줄 값이 없을 때만 오류 화면을 쓴다.
  if (isError && !me) {
    return (
      <SettingsSection title={SERVICE_SETTINGS_TITLE}>
        <p role="alert" className="px-3.25 text-body-s text-gray-500">
          {SETTINGS_LOAD_ERROR_MESSAGE}
        </p>
      </SettingsSection>
    );
  }

  return (
    <SettingsSection title={SERVICE_SETTINGS_TITLE}>
      <ul aria-busy={isPending} className="flex flex-col gap-2.5">
        {TOGGLE_FIELDS.map((field) => {
          const mutation = mutations[field];
          // 저장된 값이 없는 회원(null)은 On으로 보인다(Plan 결정 사항, 서버 값은 바꾸지 않음).
          const checked = me?.[field] ?? true;

          return (
            <li key={field}>
              <SettingToggleRow
                label={SETTING_LABELS[field]}
                checked={checked}
                disabled={isPending || mutation.isPending}
                onCheckedChange={(value) => {
                  mutation.mutate({ field, value }, { onError: showSaveError });
                }}
              />
            </li>
          );
        })}
        <li>
          <SettingSegmentRow
            label={SETTING_LABELS.sentPraiseVisibility}
            options={SENT_PRAISE_VISIBILITY_OPTIONS}
            value={me?.sentPraiseVisibility ?? DEFAULT_SENT_PRAISE_VISIBILITY}
            disabled={isPending || visibilityMutation.isPending}
            onValueChange={(visibility) => {
              visibilityMutation.mutate(visibility, {
                onError: showSaveError,
              });
            }}
          />
        </li>
      </ul>
      <Toast message={toastMessage} />
    </SettingsSection>
  );
};

export default ServiceSettings;
