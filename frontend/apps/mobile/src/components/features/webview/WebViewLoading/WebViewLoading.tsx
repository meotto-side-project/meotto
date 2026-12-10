import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { colors } from "@/theme/colors";

export default function WebViewLoading() {
  return (
    <View style={styles.overlay}>
      <StatusBar style="light" />
      <ActivityIndicator
        color={colors.white}
        accessibilityLabel="불러오는 중"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.black,
  },
});
