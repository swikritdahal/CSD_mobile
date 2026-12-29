import type { LucideIcon } from "lucide-react-native";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fontFamilies, radius, spacing } from "@/src/theme";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({
  icon: Icon,
  title,
  message,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Icon size={48} color={colors.text.tertiary} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && (
        <Pressable
          style={styles.action}
          onPress={onAction}
          accessibilityRole="button"
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: spacing["4xl"],
    gap: spacing.sm,
  },

  title: {
    fontFamily: fontFamilies.bold,
    fontSize: 16,
    color: colors.text.primary,
    textAlign: "center",
    marginTop: spacing.sm,
  },

  message: {
    maxWidth: 280,
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text.tertiary,
    textAlign: "center",
  },

  action: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },

  actionText: {
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    color: colors.text.inverse,
  },
});
