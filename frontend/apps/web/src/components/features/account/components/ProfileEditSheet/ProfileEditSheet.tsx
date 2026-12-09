"use client";

import { type FormEvent, useId, useState } from "react";

import Button from "@/components/ui/Button/Button";
import ImageIcon from "@/components/ui/Icon/ImageIcon";
import TextField from "@/components/ui/TextField/TextField";
import Toast from "@/components/ui/Toast/Toast";
import { useToast } from "@/components/ui/Toast/useToast";
import { ApiError } from "@/lib/api/ApiError";
import { useProfileImagePicker } from "@/lib/profileImage/useProfileImagePicker";

import { ACCOUNT_ERROR_NAMES } from "../../constants/errorNames";
import { ACCOUNT_MESSAGES } from "../../constants/messages";
import { useMyProfileQuery } from "../../queries/useMyProfileQuery";
import { useUpdateProfileMutation } from "../../queries/useUpdateProfileMutation";
import {
  nicknameSchema,
  type UpdateProfileRequest,
} from "../../schemas/account";
import AccountSheet from "../AccountSheet/AccountSheet";

const TITLE = "프로필 변경";

interface ProfileEditFormProps {
  initialNickname: string;
  initialProfileImageUrl: string | null;
  onSaved: () => void;
}

const ProfileEditForm = ({
  initialNickname,
  initialProfileImageUrl,
  onSaved,
}: ProfileEditFormProps) => {
  const photoLabelId = useId();
  const { message, showToast } = useToast();
  // 시트가 열린 동안 /me가 다시 불러와져도 비교 기준이 바뀌지 않도록 연 시점의 값을 고정한다.
  const [baseline] = useState({
    nickname: initialNickname,
    profileImageUrl: initialProfileImageUrl,
  });
  const [nickname, setNickname] = useState(initialNickname);
  const [nicknameTouched, setNicknameTouched] = useState(false);
  const [nicknameServerError, setNicknameServerError] = useState<string>();
  const { mutate, isPending } = useUpdateProfileMutation();
  const { imageUrl, isUploading, pick } = useProfileImagePicker(
    initialProfileImageUrl,
    (reason) =>
      showToast(
        {
          denied: ACCOUNT_MESSAGES.photoPermissionDenied,
          pickFailed: ACCOUNT_MESSAGES.photoLoadFailed,
          uploadFailed: ACCOUNT_MESSAGES.serverError,
        }[reason],
      ),
  );

  const nicknameValid = nicknameSchema.safeParse(nickname).success;
  const nicknameChanged = nickname !== baseline.nickname;
  const imageChanged = imageUrl !== baseline.profileImageUrl;
  const canSave =
    (nicknameChanged || imageChanged) &&
    nicknameValid &&
    !isUploading &&
    !isPending;
  const nicknameError =
    nicknameServerError ??
    (!nicknameValid && nicknameTouched
      ? ACCOUNT_MESSAGES.nicknameInvalid
      : undefined);

  const changeNickname = (value: string) => {
    setNickname(value);
    setNicknameTouched(true);
    setNicknameServerError(undefined);
  };

  const handleSaveError = (error: unknown) => {
    if (
      error instanceof ApiError &&
      error.code === ACCOUNT_ERROR_NAMES.invalidNickname
    ) {
      setNicknameServerError(ACCOUNT_MESSAGES.nicknameInvalid);
      return;
    }
    showToast(ACCOUNT_MESSAGES.serverError);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSave) {
      return;
    }

    const request: UpdateProfileRequest = {
      ...(nicknameChanged ? { nickname } : {}),
      ...(imageChanged && imageUrl !== null
        ? { profileImageUrl: imageUrl }
        : {}),
    };
    mutate(request, { onSuccess: onSaved, onError: handleSaveError });
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-7.5">
      <TextField
        label="이름"
        value={nickname}
        placeholder="이름을 입력해주세요."
        autoComplete="off"
        disabled={isPending}
        error={nicknameError}
        onChange={(event) => changeNickname(event.target.value)}
        onBlur={() => setNicknameTouched(true)}
        onClear={isPending ? undefined : () => changeNickname("")}
      />
      <div
        role="group"
        aria-labelledby={photoLabelId}
        className="flex flex-col gap-2.5"
      >
        <p id={photoLabelId} className="text-title font-medium text-black">
          프로필 사진
        </p>
        <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-md bg-gray-50 text-gray-300">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- 업로드된 사진의 호스트를 next/image 설정에 고정할 수 없다
            <img
              src={imageUrl}
              alt="프로필 사진 미리보기"
              className="size-full object-cover"
            />
          ) : (
            <ImageIcon />
          )}
          {isUploading && (
            <p className="absolute inset-x-0 bottom-5 text-center text-body-s text-gray-500">
              사진을 올리는 중…
            </p>
          )}
          <button
            type="button"
            aria-label="프로필 사진 변경"
            aria-busy={isUploading}
            disabled={isUploading || isPending}
            onClick={pick}
            className="absolute inset-0 rounded-md disabled:bg-white/30"
          />
        </div>
      </div>
      <Button type="submit" size="m" disabled={!canSave}>
        저장
      </Button>
      <Toast message={message} />
    </form>
  );
};

interface ProfileEditSheetProps {
  open: boolean;
  onBack: () => void;
  onClose: () => void;
  onSaved: () => void;
}

const ProfileEditSheet = ({
  open,
  onBack,
  onClose,
  onSaved,
}: ProfileEditSheetProps) => {
  const { data, isError, refetch } = useMyProfileQuery();

  return (
    <AccountSheet open={open} title={TITLE} onBack={onBack} onClose={onClose}>
      {data ? (
        <ProfileEditForm
          initialNickname={data.nickname}
          initialProfileImageUrl={data.profileImageUrl}
          onSaved={onSaved}
        />
      ) : isError ? (
        <div className="flex flex-col items-center gap-4 py-10">
          <p role="alert" className="text-body-m text-black">
            {ACCOUNT_MESSAGES.loadFailed}
          </p>
          <Button size="m" variant="secondary" onClick={() => void refetch()}>
            다시 시도
          </Button>
        </div>
      ) : (
        <p
          aria-busy="true"
          className="py-10 text-center text-body-m text-gray-300"
        >
          불러오는 중…
        </p>
      )}
    </AccountSheet>
  );
};

export default ProfileEditSheet;
