import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import AccountSheet from "../../../components/AccountSheet/AccountSheet";
import type { SentPraiseVisibility } from "../../../schemas/account";
import {
  SENT_PRAISE_VISIBILITY_OPTIONS,
  SERVICE_SETTINGS_TITLE,
  SETTING_LABELS,
} from "../../constants/settings";
import SettingSegmentRow from "../SettingSegmentRow/SettingSegmentRow";
import SettingToggleRow from "../SettingToggleRow/SettingToggleRow";
import SettingsSection from "./SettingsSection";

// Storybook에는 QueryClient와 MSW가 없어 API를 쓰는 ServiceSettings 대신
// 같은 섹션·행 조합을 로컬 상태로 보여준다.
const ServiceSettingsPreview = () => {
  const [notificationEnabled, setNotificationEnabled] = useState(true);
  const [boardPublic, setBoardPublic] = useState(false);
  const [visibility, setVisibility] = useState<SentPraiseVisibility>("ALL");

  return (
    <SettingsSection title={SERVICE_SETTINGS_TITLE}>
      <ul className="flex flex-col gap-2.5">
        <li>
          <SettingToggleRow
            label={SETTING_LABELS.notificationEnabled}
            checked={notificationEnabled}
            onCheckedChange={setNotificationEnabled}
          />
        </li>
        <li>
          <SettingToggleRow
            label={SETTING_LABELS.boardPublic}
            checked={boardPublic}
            onCheckedChange={setBoardPublic}
          />
        </li>
        <li>
          <SettingSegmentRow
            label={SETTING_LABELS.sentPraiseVisibility}
            options={SENT_PRAISE_VISIBILITY_OPTIONS}
            value={visibility}
            onValueChange={setVisibility}
          />
        </li>
      </ul>
    </SettingsSection>
  );
};

const meta = {
  title: "features/account/settings/SettingsSection",
  component: ServiceSettingsPreview,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ServiceSettingsPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InAccountSheet: Story = {
  render: () => (
    <AccountSheet open onClose={() => {}}>
      <ServiceSettingsPreview />
    </AccountSheet>
  ),
};
