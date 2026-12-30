import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { colors } from "@/src/theme";
import type { SpectrogramData } from "@/src/types/spectrogram";

import HeatmapLoader from "./HeatmapLoader";

interface SpectrogramProps {
  data: SpectrogramData;
  width?: number;
  height?: number;
  animated?: boolean;
  delay?: number;
  /** Where playback is, from 0 to 1. */
  progress?: number;
}

export default function Spectrogram({
  data,
  width = 320,
  height = 160,
  animated = false,
  delay = 0,
  progress,
}: SpectrogramProps) {
  const reducedMotion = useReducedMotion();
  // Fixed at mount, so turning the prop off mid-sweep doesn't cut it short.
  const [sweeps] = useState(animated && !reducedMotion);
  const sweep = useSharedValue(sweeps ? 0 : 1);

  useEffect(() => {
    if (!sweeps) return;
    sweep.set(
      withDelay(
        delay,
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      ),
    );
  }, [sweep, sweeps, delay]);

  const sweepStyle = useAnimatedStyle(() => ({ width: sweep.get() * width }));
  const playheadStyle = useAnimatedStyle(() => ({
    opacity: sweep.get() > 0 && sweep.get() < 1 ? 1 : 0,
    transform: [{ translateX: sweep.get() * width }],
  }));

  return (
    <View style={[styles.container, { width, height }]}>
      <Animated.View style={[styles.sweep, sweepStyle]}>
        <HeatmapLoader data={data} width={width} height={height} />
      </Animated.View>
      {sweeps && <Animated.View style={[styles.playhead, playheadStyle]} />}
      {progress !== undefined && (
        <View
          style={[
            styles.playhead,
            { transform: [{ translateX: progress * width }] },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#000004",
  },

  sweep: {
    height: "100%",
    overflow: "hidden",
  },

  playhead: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: -2,
    width: 2,
    backgroundColor: colors.goldenLight,
  },
});
