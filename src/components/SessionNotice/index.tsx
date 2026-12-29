import { router } from "expo-router";
import { X } from "lucide-react-native";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSession } from "@/src/hooks/useSession";
import { dismissExpired } from "@/src/services/session";
import { colors, fontFamilies, radius, spacing } from "@/src/theme";

export default function SessionNotice() {
  const { expired } = useSession();
  const insets = useSafeAreaInsets();

  if (!expired) return null;

  const handleSignIn = () => {
    dismissExpired();
    router.push("/sign-in");
  };

  return (
    <View
      style={[styles.notice, { top: insets.top + spacing.sm }]}
      accessibilityRole="alert"
    >
      <Text style={styles.text}>Your session ended.</Text>
      <Pressable onPress={handleSignIn} hitSlop={8}>
        <Text style={styles.link}>Sign in again</Text>
      </Pressable>
      <Pressable
        onPress={dismissExpired}
        hitSlop={8}
        accessibilityLabel="Dismiss"
      >
        <X size={18} color={colors.text.tertiary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },

  text: {
    flex: 1,
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.text.primary,
  },

  link: {
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    color: colors.primary,
  },
});
