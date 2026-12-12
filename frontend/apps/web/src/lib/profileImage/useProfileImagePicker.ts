import { useEffect, useEffectEvent, useRef, useState } from "react";

import { isSessionEnded } from "@/lib/api/ApiError";
import { postToNative } from "@/lib/bridge/postToNative";
import {
  type ProfileImagePickedPayload,
  subscribeProfileImagePicked,
} from "@/lib/bridge/subscribeProfileImagePicked";

import { base64ToFile } from "./base64ToFile";
import { useUploadProfileImageMutation } from "./uploadProfileImage";

// denied: 사진 접근 권한 거부, pickFailed: 앱이 사진을 불러오지 못함(error) 또는 받은 데이터를 파일로 바꾸지 못함,
// uploadFailed: C-3 업로드 실패. 화면마다 문구가 달라 구분해서 알린다.
export type ProfileImagePickFailure = "denied" | "pickFailed" | "uploadFailed";

export const useProfileImagePicker = (
  initialImageUrl: string | null,
  onFailure: (reason: ProfileImagePickFailure) => void,
) => {
  const [imageUrl, setImageUrl] = useState(initialImageUrl);
  const waitingRef = useRef(false);
  const { mutate, isPending } = useUploadProfileImageMutation();

  const handlePicked = useEffectEvent((payload: ProfileImagePickedPayload) => {
    if (!waitingRef.current) {
      return;
    }
    waitingRef.current = false;

    if (payload.status === "cancelled") {
      return;
    }
    if (payload.status === "denied") {
      onFailure("denied");
      return;
    }
    if (payload.status === "error") {
      onFailure("pickFailed");
      return;
    }

    try {
      const file = base64ToFile(
        payload.base64,
        payload.mimeType,
        "profile.jpg",
      );
      mutate(file, {
        onSuccess: ({ imageUrl: uploaded }) => setImageUrl(uploaded),
        onError: (error) => {
          if (isSessionEnded(error)) {
            return;
          }
          onFailure("uploadFailed");
        },
      });
    } catch {
      onFailure("pickFailed");
    }
  });

  useEffect(() => subscribeProfileImagePicked(handlePicked), []);

  const pick = () => {
    if (isPending) {
      return;
    }
    waitingRef.current = true;
    postToNative({ type: "PICK_PROFILE_IMAGE" });
  };

  return { imageUrl, isUploading: isPending, pick };
};
