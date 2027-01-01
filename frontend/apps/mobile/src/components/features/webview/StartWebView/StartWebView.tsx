import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";

import AppWebView from "@/components/features/webview/AppWebView/AppWebView";
import { useInitialNotificationPath } from "@/components/features/webview/hooks/useInitialNotificationPath";
import { useStartFlags } from "@/components/features/webview/hooks/useStartFlags";
import { resolveStartPath } from "@/components/features/webview/utils/resolveStartPath";
import { webOrigin } from "@/lib/config/env";

export default function StartWebView() {
  const flags = useStartFlags();
  const initialNotification = useInitialNotificationPath();

  const hideSplash = useCallback(() => {
    SplashScreen.hide();
  }, []);

  useEffect(() => {
    if (!webOrigin) {
      hideSplash();
    }
  }, [hideSplash]);

  if (!webOrigin) {
    return (
      <View style={styles.message}>
        <Text>EXPO_PUBLIC_WEB_URL이 설정되지 않았거나 올바르지 않습니다.</Text>
      </View>
    );
  }

  if (!flags || !initialNotification.ready) {
    return null;
  }

  // 알림으로 켜졌어도 로그인 전이면 알림 화면을 볼 수 없으므로 평소 시작 경로로 연다.
  const startPath =
    flags.loggedIn && initialNotification.path
      ? initialNotification.path
      : resolveStartPath(flags);

  return (
    <AppWebView
      origin={webOrigin}
      startPath={startPath}
      loggedIn={flags.loggedIn}
      onboardingSeen={flags.onboardingSeen}
      onFirstLoadEnd={hideSplash}
    />
  );
}

const styles = StyleSheet.create({
  message: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
