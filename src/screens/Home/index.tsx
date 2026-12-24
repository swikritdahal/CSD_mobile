import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect } from "react";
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
import { useCarRecorder } from "@/src/hooks/useCarRecorder";
import { colors, fontFamilies, spacing } from "@/src/theme";
import { formatDuration } from "@/src/utils/formatDuration";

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

  // The record button on History opens Home with this param.
  useEffect(() => {
    if (!record) return;
    router.setParams({ record: undefined });
    start();
  }, [record, start]);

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

  // TODO: upload the recording once the analysis API is connected. Analysis shows mock data until then.
  const handleRequestAnalysis = () => {
    discard();
    router.push("/analysis");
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
          onRequestAnalysis={handleRequestAnalysis}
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
