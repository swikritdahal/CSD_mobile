import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef } from "react";
import { Linking, Platform, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import HomeBottomBar from "@/src/components/HomeBottomBar";
import HomeHeader from "@/src/components/HomeHeader";
import RecordingPopup from "@/src/components/RecordingPopup";
import RecordingScene from "@/src/components/RecordingScene";
import { useAnalysis } from "@/src/hooks/useAnalysis";
import { useCarRecorder } from "@/src/hooks/useCarRecorder";
import Analyzing from "@/src/screens/Analyzing";
import { rememberAnalysis, rememberRecording } from "@/src/services/analysis";
import { colors, fontFamilies, spacing } from "@/src/theme";
import { formatDuration } from "@/src/utils/formatDuration";

const HANDOVER_MS = 600;

export default function Home() {
  const { record } = useLocalSearchParams<{ record?: string }>();
  const {
    isRecording,
    elapsedMs,
    recording,
    error,
    levels,
    start,
    stop,
    discard,
  } = useCarRecorder();

  const {
    status: analysisStatus,
    result,
    failure,
    analyze,
    reset,
  } = useAnalysis();
  const handoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (handoverTimer.current) clearTimeout(handoverTimer.current);
    },
    [],
  );

  const endHandover = useCallback(() => {
    if (!handoverTimer.current) return;
    clearTimeout(handoverTimer.current);
    handoverTimer.current = null;
    discard();
    reset();
  }, [discard, reset]);

  const handleFinished = useCallback(() => {
    if (!result) return;
    rememberAnalysis(result);
    if (recording) rememberRecording(result.id, recording);
    router.push({
      pathname: "/analysis",
      params: { id: result.id, reveal: "1" },
    });
    // The finished loader stays up until the report has faded in, so Home doesn't flash between them.
    handoverTimer.current = setTimeout(endHandover, HANDOVER_MS);
  }, [result, recording, endHandover]);

  // The record buttons on History and Analysis open Home with this param.
  useEffect(() => {
    if (!record) return;
    router.setParams({ record: undefined });
    // Otherwise a tap right after the report opens has its new recording discarded by the timer.
    endHandover();
    start();
  }, [record, start, endHandover]);

  const live = useDerivedValue(() =>
    withTiming(isRecording ? 1 : 0, { duration: isRecording ? 320 : 420 }),
  );
  const illustrationStyle = useAnimatedStyle(() => ({
    opacity: 1 - live.get(),
    transform: [{ scale: 1 + live.get() * 0.5 }],
  }));

  const handleRecordAgain = () => {
    discard();
    start();
  };

  const renderMessage = () => {
    if (isRecording) {
      return (
        <Animated.View key="live" entering={FadeIn} style={styles.message}>
          <Text style={styles.timer}>{formatDuration(elapsedMs)}</Text>
          <Text style={styles.instruction}>Listening to your car…</Text>
        </Animated.View>
      );
    }

    if (error === "permission") {
      return (
        <Text style={styles.instruction}>
          CSD needs your microphone{"\n"}to hear your car.
          {Platform.OS !== "web" && (
            <Text style={styles.link} onPress={() => Linking.openSettings()}>
              {"\n"}Open settings
            </Text>
          )}
        </Text>
      );
    }

    if (error) {
      return (
        <Text style={styles.instruction}>
          Recording didn&apos;t work.{"\n"}Tap record to try again.
        </Text>
      );
    }

    return (
      <Text style={styles.instruction}>
        Click on record so we can{"\n"}
        help with the diagnosis{"\n"}
        for your car.
      </Text>
    );
  };

  // Rendered in place of Home, so the recording is still here after a cancel or a failure.
  if (recording && analysisStatus !== "idle") {
    return (
      <Analyzing
        status={analysisStatus}
        failure={failure}
        onRetry={() => analyze(recording)}
        onCancel={reset}
        onFinished={handleFinished}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <HomeHeader />

        <View style={styles.centerContent}>
          <View style={styles.stage}>
            <Animated.Image
              source={require("@/assets/images/csd_home_background.png")}
              style={[styles.illustration, illustrationStyle]}
              resizeMode="contain"
            />
            <RecordingScene active={isRecording} levels={levels} />
          </View>

          <View style={styles.messageSlot}>{renderMessage()}</View>
        </View>

        <View style={styles.bottomBarWrapper}>
          <HomeBottomBar
            onRecord={isRecording ? stop : start}
            onDiscard={isRecording ? discard : undefined}
            isRecording={isRecording}
          />
        </View>
      </View>

      {recording && (
        <RecordingPopup
          recording={recording}
          onRequestAnalysis={() => analyze(recording)}
          onRecordAgain={handleRecordAgain}
          onDiscard={discard}
        />
      )}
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
    justifyContent: "space-between",
  },

  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
  },

  stage: {
    width: 340,
    height: 340,
  },

  illustration: {
    width: 340,
    height: 340,
  },

  messageSlot: {
    width: "100%",
    minHeight: 112,
    alignItems: "center",
    marginTop: -40,
  },

  message: {
    width: "100%",
    alignItems: "center",
    gap: spacing.sm,
  },

  timer: {
    fontFamily: fontFamilies.bold,
    fontSize: 40,
    lineHeight: 48,
    color: colors.primaryDark,
    fontVariant: ["tabular-nums"],
  },

  instruction: {
    fontFamily: fontFamilies.italic,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    color: colors.primaryLight,
  },

  link: {
    fontFamily: fontFamilies.bold,
    color: colors.primary,
  },

  bottomBarWrapper: {
    paddingBottom: 0,
  },
});
