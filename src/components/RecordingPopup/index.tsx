import { Stethoscope } from "lucide-react-native";
import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import ClipPlayer from "@/src/components/ClipPlayer";
import type { Recording } from "@/src/hooks/useCarRecorder";
import { usePlayback } from "@/src/hooks/usePlayback";
import { colors, fontFamilies, radius, spacing } from "@/src/theme";

interface RecordingPopupProps {
  recording: Recording;
  onRequestAnalysis: () => void;
  onRecordAgain: () => void;
  onDiscard: () => void;
}

export default function RecordingPopup({
  recording,
  onRequestAnalysis,
  onRecordAgain,
  onDiscard,
}: RecordingPopupProps) {
  const playback = usePlayback(recording);

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onDiscard}
    >
      <View style={styles.backdrop}>
        <Animated.View
          entering={FadeInDown.duration(280)}
          style={styles.card}
          accessibilityViewIsModal
        >
          <Text style={styles.helpText}>
            Got it. Play it back, or record again.
          </Text>

          <ClipPlayer
            recording={recording}
            playback={playback}
            action={
              <Pressable
                onPress={onRequestAnalysis}
                style={({ pressed }) => [
                  styles.analyzeButton,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Request analysis"
              >
                <Stethoscope size={20} color={colors.text.inverse} />
              </Pressable>
            }
          />

          <View style={styles.secondaryRow}>
            <Pressable
              style={styles.secondaryButton}
              onPress={onRecordAgain}
              accessibilityRole="button"
            >
              <Text style={styles.recordAgainText}>Record again</Text>
            </Pressable>
            <Pressable
              style={styles.secondaryButton}
              onPress={onDiscard}
              accessibilityRole="button"
            >
              <Text style={styles.discardText}>Discard</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    backgroundColor: colors.overlay,
  },

  card: {
    width: "100%",
    maxWidth: 360,
    gap: spacing.md,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
  },

  helpText: {
    fontFamily: fontFamilies.italic,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    color: colors.primary,
  },

  analyzeButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: colors.primary,
  },

  pressed: {
    opacity: 0.85,
  },

  secondaryRow: {
    flexDirection: "row",
  },

  secondaryButton: {
    flex: 1,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  recordAgainText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.primary,
  },

  discardText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.text.secondary,
  },
});
