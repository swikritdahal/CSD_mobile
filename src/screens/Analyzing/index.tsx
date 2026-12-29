import React, { useEffect, useState } from "react";
import { BackHandler, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import Button from "@/src/components/Button";
import type { AnalysisFailure, AnalysisStatus } from "@/src/hooks/useAnalysis";
import { colors, fontFamilies, spacing } from "@/src/theme";

import GaugeSpinner from "./GaugeSpinner";
import SpinnerVerb from "./SpinnerVerb";

const SLOW_AFTER_MS = 15000;
const FINISH_MS = 950;

interface AnalyzingProps {
  status: Exclude<AnalysisStatus, "idle">;
  failure: AnalysisFailure | null;
  onRetry: () => void;
  onCancel: () => void;
  onFinished: () => void;
}

export default function Analyzing({
  status,
  failure,
  onRetry,
  onCancel,
  onFinished,
}: AnalyzingProps) {
  const failed = status === "failed";
  const done = status === "done";
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (status !== "analyzing") return;
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [status]);

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(onFinished, FINISH_MS);
    return () => clearTimeout(timer);
  }, [done, onFinished]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      onCancel();
      return true;
    });
    return () => subscription.remove();
  }, [onCancel]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <Animated.View entering={FadeIn.duration(300)} style={styles.container}>
        <View style={styles.content}>
          <GaugeSpinner status={status} />

          <View style={styles.message}>
            {failed ? (
              <Text style={styles.failedTitle}>
                {failure?.rejected
                  ? "We can't use this one"
                  : "The analysis stalled"}
              </Text>
            ) : (
              <SpinnerVerb done={done} />
            )}
            <Text style={styles.subtitle}>
              {failed
                ? failure?.message
                : done
                  ? "Here's what we found"
                  : isSlow
                  ? "Still working on it. This one is taking a little longer."
                  : "Going through the sound of your car"}
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          {failed && !failure?.rejected && (
            <Button
              title="Try again"
              onPress={onRetry}
              fullWidth={false}
              style={styles.retryButton}
            />
          )}
          <Pressable
            style={[styles.cancelButton, done && styles.hidden]}
            onPress={onCancel}
            disabled={done}
            accessibilityRole="button"
          >
            <Text style={styles.cancelText}>
              {failed ? "Back to recording" : "Cancel"}
            </Text>
          </Pressable>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surfaceSecondary,
  },

  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },

  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing["2xl"],
  },

  message: {
    width: "100%",
    minHeight: 100,
    alignItems: "center",
    gap: spacing.sm,
  },

  failedTitle: {
    fontFamily: fontFamilies.italic,
    fontSize: 28,
    lineHeight: 44,
    color: colors.text.primary,
  },

  subtitle: {
    maxWidth: 280,
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    color: colors.text.secondary,
  },

  // Tall enough for both buttons, so the dial stays put when the analysis fails.
  footer: {
    height: 100,
    alignItems: "center",
    justifyContent: "flex-end",
    gap: spacing.xs,
  },

  retryButton: {
    height: 44,
    paddingHorizontal: spacing.xl,
  },

  cancelButton: {
    height: 48,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },

  hidden: {
    opacity: 0,
  },

  cancelText: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: colors.text.secondary,
  },
});
