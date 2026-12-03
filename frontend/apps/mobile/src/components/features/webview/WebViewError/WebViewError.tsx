import { StatusBar } from "expo-status-bar";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/theme/colors";
import { radius } from "@/theme/radius";
import { sizes } from "@/theme/sizes";
import { spacing } from "@/theme/spacing";
import { fontWeight, typography } from "@/theme/typography";

type WebViewErrorProps = {
  onRetry: () => void;
};

const RETRY_LABEL = "다시 시도";

export default function WebViewError({ onRetry }: WebViewErrorProps) {
  return (
    <View style={styles.overlay}>
      {/* 루트의 dark 상태바는 검정 배경에서 보이지 않아 이 화면이 떠 있는 동안만 바꾼다. */}
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <Text style={styles.title} accessibilityRole="header">
            연결이 원활하지 않아요
          </Text>
          <Text style={styles.description}>
            인터넷 연결을 확인한 뒤 다시 시도해 주세요
          </Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel={RETRY_LABEL}
        >
          <Text style={styles.buttonText}>{RETRY_LABEL}</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.black,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  title: {
    ...typography.h3,
    fontWeight: fontWeight.medium,
    color: colors.white,
    textAlign: "center",
  },
  description: {
    ...typography.bodyM,
    fontWeight: fontWeight.regular,
    color: colors.gray300,
    textAlign: "center",
  },
  button: {
    minHeight: sizes.buttonM,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.gray50,
  },
  pressed: {
    backgroundColor: colors.gray200,
  },
  buttonText: {
    ...typography.buttonM,
    fontWeight: fontWeight.medium,
    color: colors.gray700,
  },
});
