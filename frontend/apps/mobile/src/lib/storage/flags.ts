import { File, Paths } from "expo-file-system";
import * as SecureStore from "expo-secure-store";

const FLAG_KEY = {
  loggedIn: "loggedIn",
  onboardingSeen: "onboardingSeen",
  installMarked: "installMarked",
} as const;

const INSTALL_MARKER_FILE = "install-marker";

const FLAG_ON = "true";

export type StartFlags = {
  loggedIn: boolean;
  onboardingSeen: boolean;
};

async function readFlag(key: string): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(key)) === FLAG_ON;
  } catch {
    return false;
  }
}

// 저장 실패는 다음 실행 때 온보딩·로그인을 한 번 더 보는 정도라 현재 세션을 막지 않는다.
async function writeFlag(key: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, FLAG_ON);
  } catch {
    return;
  }
}

async function deleteFlag(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    return;
  }
}

function installMarkerExists(): boolean {
  return new File(Paths.document, INSTALL_MARKER_FILE).exists;
}

function writeInstallMarker(): boolean {
  try {
    new File(Paths.document, INSTALL_MARKER_FILE).create({ overwrite: true });
    return true;
  } catch {
    return false;
  }
}

// iOS Keychain은 앱을 지워도 남고 문서 폴더는 함께 지워지므로, 둘을 비교해 재설치를 알아낸다.
async function resetFlagsIfReinstalled(): Promise<void> {
  let installMarked: boolean;
  let markerExists: boolean;
  try {
    installMarked =
      (await SecureStore.getItemAsync(FLAG_KEY.installMarked)) === FLAG_ON;
    markerExists = installMarkerExists();
  } catch {
    return;
  }

  if (installMarked && markerExists) {
    return;
  }

  // 기록 키가 없으면 이 기능 이전 버전에서 업데이트한 사용자일 수 있어 로그인을 지우지 않는다.
  if (!installMarked) {
    if (writeInstallMarker()) {
      await writeFlag(FLAG_KEY.installMarked);
    }
    return;
  }

  await Promise.all([
    deleteFlag(FLAG_KEY.loggedIn),
    deleteFlag(FLAG_KEY.onboardingSeen),
  ]);
  // 파일 없이 기록 키만 남으면 다음 실행마다 재설치로 판단하므로, 첫 업데이트와 같은 상태로 되돌린다.
  if (!writeInstallMarker()) {
    await deleteFlag(FLAG_KEY.installMarked);
  }
}

let installCheck: Promise<void> | null = null;

export async function readStartFlags(): Promise<StartFlags> {
  installCheck ??= resetFlagsIfReinstalled();
  await installCheck;
  const [loggedIn, onboardingSeen] = await Promise.all([
    readFlag(FLAG_KEY.loggedIn),
    readFlag(FLAG_KEY.onboardingSeen),
  ]);
  return { loggedIn, onboardingSeen };
}

export function saveLoggedIn(): Promise<void> {
  return writeFlag(FLAG_KEY.loggedIn);
}

export function clearLoggedIn(): Promise<void> {
  return deleteFlag(FLAG_KEY.loggedIn);
}

export function saveOnboardingSeen(): Promise<void> {
  return writeFlag(FLAG_KEY.onboardingSeen);
}
