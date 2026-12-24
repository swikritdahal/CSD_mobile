import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { Pause, Play } from "lucide-react-native";
import React, { useMemo, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Recording } from "@/src/hooks/useCarRecorder";
import { colors, fontFamilies, radius, spacing } from "@/src/theme";
import { formatDuration } from "@/src/utils/formatDuration";

const BAR_COUNT = 30;

function toBars(levels: number[]) {
  return Array.from({ length: BAR_COUNT }, (_, i) => {
    const from = Math.floor((i * levels.length) / BAR_COUNT);
    const to = Math.max(from + 1, Math.floor(((i + 1) * levels.length) / BAR_COUNT));
    return Math.max(0, ...levels.slice(from, to));
  });
}

interface ClipPlayerProps {
  recording: Recording;
  action?: ReactNode;
}

export default function ClipPlayer({ recording, action }: ClipPlayerProps) {
  const player = useAudioPlayer(recording.uri, { updateInterval: 60 });
  const status = useAudioPlayerStatus(player);
  const bars = useMemo(() => toBars(recording.levels), [recording.levels]);

  const positionMs = status.currentTime * 1000;
  const progress = status.didJustFinish ? 1 : positionMs / recording.durationMs;

  const handleToggle = async () => {
    if (status.playing) {
      player.pause();
      return;
    }
    if (status.didJustFinish || progress >= 0.98) await player.seekTo(0);
    player.play();
  };

  return (
    <View style={styles.card}>
      <Pressable
        onPress={handleToggle}
        style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={status.playing ? "Pause recording" : "Play recording"}
      >
        {status.playing ? (
          <Pause size={18} color={colors.primary} fill={colors.primary} />
        ) : (
          <Play size={18} color={colors.primary} fill={colors.primary} />
        )}
      </Pressable>

      <View style={styles.waveform}>
        {bars.map((level, index) => (
          <View
            key={index}
            style={[
              styles.bar,
              {
                height: 3 + level * 29,
                backgroundColor:
                  index / BAR_COUNT < progress ? colors.primary : colors.disabled,
              },
            ]}
          />
        ))}
      </View>

      <Text style={styles.time}>
        {formatDuration(status.playing ? positionMs : recording.durationMs)}
      </Text>

      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    width: "100%",
    padding: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceSecondary,
  },

  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },

  pressed: {
    opacity: 0.85,
  },

  waveform: {
    flex: 1,
    height: 32,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  bar: {
    width: 2.5,
    borderRadius: 1.25,
  },

  time: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.text.secondary,
    fontVariant: ["tabular-nums"],
  },
});
