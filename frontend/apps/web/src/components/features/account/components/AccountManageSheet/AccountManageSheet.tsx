"use client";

import { useState } from "react";

import ServiceSettings from "../../settings/components/ServiceSettings/ServiceSettings";
import ShareBoardSection from "../../share/components/ShareBoardSection/ShareBoardSection";
import WithdrawDoneDialog from "../../withdraw/components/WithdrawDoneDialog/WithdrawDoneDialog";
import WithdrawFlow from "../../withdraw/components/WithdrawFlow/WithdrawFlow";
import AccountSheet from "../AccountSheet/AccountSheet";
import LogoutButton from "../LogoutButton/LogoutButton";
import MyProfileSection from "../MyProfileSection/MyProfileSection";
import ProfileEditSheet from "../ProfileEditSheet/ProfileEditSheet";

interface AccountManageSheetProps {
  open: boolean;
  onClose: () => void;
}

const AccountManageSheet = ({ open, onClose }: AccountManageSheetProps) => {
  const [editingProfile, setEditingProfile] = useState(false);
  const [withdrawn, setWithdrawn] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) setEditingProfile(false);
  }

  // 탈퇴 성공 시 queryClient.clear()로 캐시가 비워져, 섹션이 남아 다시 렌더되면 탈퇴한 계정으로
  // 내 정보, 공유 링크를 다시 요청한다. 그래서 탈퇴 뒤에는 시트를 숨겨 섹션을 모두 내린다.
  const sheetOpen = open && !withdrawn;
  const closeProfileEdit = () => setEditingProfile(false);

  return (
    <>
      <AccountSheet open={sheetOpen} onClose={onClose}>
        <div className="flex flex-col gap-5">
          <MyProfileSection onEditProfile={() => setEditingProfile(true)} />
          <div className="flex flex-col gap-7.5">
            <ShareBoardSection />
            <ServiceSettings />
            <div className="flex flex-col gap-2.5">
              <LogoutButton />
              <WithdrawFlow onWithdrawn={() => setWithdrawn(true)} />
            </div>
          </div>
        </div>
      </AccountSheet>
      {/* 프로필 변경 시트의 Escape, 딤 누르기, 저장 성공은 모두 뒤로가기와 같다(Spec F-40). 계정관리 시트는 남는다. */}
      {sheetOpen && editingProfile && (
        <ProfileEditSheet
          open
          onBack={closeProfileEdit}
          onClose={closeProfileEdit}
          onSaved={closeProfileEdit}
        />
      )}
      {/* 시트를 숨긴 뒤에도 확인을 누를 때까지 남도록 시트 바깥에 그린다. */}
      {withdrawn && <WithdrawDoneDialog />}
    </>
  );
};

export default AccountManageSheet;
