import { Linking } from "react-native";

import { resolveIntentUrl } from "@/components/features/webview/utils/resolveIntentUrl";

async function tryOpen(url: string | null): Promise<boolean> {
  if (!url) {
    return false;
  }
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

// 안드로이드 Linking.openURL은 intent:// 를 그대로 ACTION_VIEW로 보내 실패하므로
// 카카오 하이브리드 앱 가이드처럼 앱 URL → 대체 URL → 스토어 순으로 직접 연다.
// 대체 URL은 웹뷰가 우리 origin만 허용하므로 웹뷰 안이 아니라 외부로 연다.
export async function openIntentUrl(url: string): Promise<void> {
  const intent = resolveIntentUrl(url);
  if (!intent) {
    return;
  }
  if (await tryOpen(intent.appUrl)) {
    return;
  }
  if (await tryOpen(intent.fallbackUrl)) {
    return;
  }
  if (intent.packageName) {
    await tryOpen(`market://details?id=${intent.packageName}`);
  }
}
