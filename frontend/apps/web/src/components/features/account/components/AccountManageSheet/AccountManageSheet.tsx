"use client";

import { memo, useCallback, useState } from "react";

import ServiceSettings from "../../settings/components/ServiceSettings/ServiceSettings";
import ShareBoardSection from "../../share/components/ShareBoardSection/ShareBoardSection";
import WithdrawDoneDialog from "../../withdraw/components/WithdrawDoneDialog/WithdrawDoneDialog";
import WithdrawFlow from "../../withdraw/components/WithdrawFlow/WithdrawFlow";
import AccountSheet from "../AccountSheet/AccountSheet";
import LogoutButton from "../LogoutButton/LogoutButton";
import MyProfileSection from "../MyProfileSection/MyProfileSection";
import ProfileEditSheet from "../ProfileEditSheet/ProfileEditSheet";

interface AccountManageSectionsProps {
  onEditProfile: () => void;
  onWithdrawn: () => void;
}

// 탈퇴 성공 시 queryClient.clear()로 캐시가 비워진다. 그 뒤 섹션이 다시 렌더되면 쿼리가 새로 만들어져
// 탈퇴한 계정으로 내 정보, 공유 링크를 다시 요청하므로, 부모 상태가 바뀌어도 섹션은 다시 렌더되지 않게 memo로 막는다.
const AccountManageSections = memo(function AccountManageSections({
  onEditProfile,
  onWithdrawn,
}: AccountManageSectionsProps) {
  return (
    <div className="flex flex-col gap-5">
      <MyProfileSection onEditProfile={onEditProfile} />
      <div className="flex flex-col gap-7.5">
        <ShareBoardSection />
        <ServiceSettings />
        <div className="flex flex-col gap-2.5">
          <LogoutButton />
          <WithdrawFlow onWithdrawn={onWithdrawn} />
        </div>
      </div>
    </div>
  );
});

interface AccountManageSheetProps {
  open: boolean;
  onClose: () => void;
}

const AccountManageSheet = ({ open, onClose }: AccountManageSheetProps) => {
  const [editingProfile, setEditingProfile] = useState(false);
  const [withdrawn, setWithdrawn] = useState(false);
  const [closedAfterWithdraw, setClosedAfterWithdraw] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) setEditingProfile(false);
    if (!open && withdrawn) setClosedAfterWithdraw(true);
  }

  // 탈퇴 직후에는 완료 팝업 뒤로 시트가 보여야 한다(Figma 11/02). 하지만 한 번 닫힌 뒤 다시 열면 섹션이 새로 마운트되어
  // 탈퇴한 계정으로 내 정보, 공유 링크를 다시 요청하므로 그때부터는 열지 않는다.
  const sheetOpen = open && !closedAfterWithdraw;

  const openProfileEdit = useCallback(() => setEditingProfile(true), []);
  const closeProfileEdit = useCallback(() => setEditingProfile(false), []);
  const showWithdrawDone = useCallback(() => setWithdrawn(true), []);

  return (
    <>
      <AccountSheet open={sheetOpen} onClose={onClose}>
        <AccountManageSections
          onEditProfile={openProfileEdit}
          onWithdrawn={showWithdrawDone}
        />
      </AccountSheet>
      {/* 프로필 변경 시트의 Escape, 딤 누르기, 저장 성공은 모두 뒤로가기와 같다(Spec F-40). 계정관리 시트는 남는다. */}
      {open && editingProfile && (
        <ProfileEditSheet
          open
          onBack={closeProfileEdit}
          onClose={closeProfileEdit}
          onSaved={closeProfileEdit}
        />
      )}
      {/* 시트가 닫혀도 확인을 누를 때까지 남도록 시트 바깥에 그린다. */}
      {withdrawn && <WithdrawDoneDialog />}
    </>
  );
};

export default AccountManageSheet;
