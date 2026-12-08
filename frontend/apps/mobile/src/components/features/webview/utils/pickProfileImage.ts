import type { ImageManipulatorContext, ImageRef } from "expo-image-manipulator";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import type { ProfileImagePickedPayload } from "@/components/features/webview/schemas/bridge";

const MAX_LONG_SIDE = 1024;
const JPEG_COMPRESS = 0.8;

export async function pickProfileImage(): Promise<ProfileImagePickedPayload> {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    // iOS "선택한 사진만 허용"은 granted가 false일 수 있어 limited도 허용으로 본다.
    if (!permission.granted && permission.accessPrivileges !== "limited") {
      return { status: "denied" };
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images",
      allowsEditing: false,
      quality: 1,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) {
      return { status: "cancelled" };
    }

    const base64 = await toResizedJpegBase64(asset);
    return base64
      ? { status: "picked", mimeType: "image/jpeg", base64 }
      : { status: "error" };
  } catch {
    return { status: "error" };
  }
}

async function toResizedJpegBase64(
  asset: ImagePicker.ImagePickerAsset,
): Promise<string | undefined> {
  let context: ImageManipulatorContext | undefined;
  let image: ImageRef | undefined;
  try {
    context = ImageManipulator.manipulate(asset.uri);

    // 일부 기기는 asset 크기를 0으로 주므로 그때는 원본을 한 번 렌더해 크기를 얻는다.
    let { width, height } = asset;
    if (!width || !height) {
      const original = await context.renderAsync();
      ({ width, height } = original);
      original.release();
    }

    if (Math.max(width, height) > MAX_LONG_SIDE) {
      context.resize(
        width >= height ? { width: MAX_LONG_SIDE } : { height: MAX_LONG_SIDE },
      );
    }

    image = await context.renderAsync();
    // 원본이 HEIC여도 JPEG로 다시 인코딩된다.
    const saved = await image.saveAsync({
      format: SaveFormat.JPEG,
      compress: JPEG_COMPRESS,
      base64: true,
    });
    return saved.base64 || undefined;
  } finally {
    image?.release();
    context?.release();
  }
}
