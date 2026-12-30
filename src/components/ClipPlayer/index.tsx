import { Pause, Play } from "lucide-react-native";
import React, { useMemo, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import type { Playback } from "@/src/hooks/usePlayback";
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
  recording: { durationMs: number; levels: number[] };
  playback: Playback;
  loading?: boolean;
  action?: ReactNode;
}

export default function ClipPlayer({
  recording,
  playback,
  loading = false,
  action,
}: ClipPlayerProps) {
  const { playing, positionMs, progress, toggle } = playback;
  const bars = useMemo(() => toBars(recording.levels), [recording.levels]);

  return (
    <View style={styles.card}>
      <Pressable
        onPress={toggle}
        disabled={loading}
        style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={playing ? "Pause recording" : "Play recording"}
        accessibilityState={{ disabled: loading, busy: loading }}
      >
        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : playing ? (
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
        {formatDuration(playing ? positionMs : recording.durationMs)}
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
