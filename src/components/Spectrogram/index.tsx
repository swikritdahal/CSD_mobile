import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { colors } from "@/src/theme";

interface SpectrogramProps {
  width?: number;
  height?: number;
  barCount?: number;
  animated?: boolean;
  delay?: number;
}

export default function Spectrogram({
  width = 320,
  height = 160,
  barCount = 80,
  animated = false,
  delay = 0,
}: SpectrogramProps) {
  const bars = useMemo(() => {
    const items: {
      x: number;
      y: number;
      w: number;
      h: number;
      opacity: number;
    }[] = [];
    const barWidth = width / barCount;

    for (let i = 0; i < barCount; i++) {
      const seed = Math.sin(i * 12.9898 + 1) * 43758.5453;
      const normalized = seed - Math.floor(seed);
      const intensity = 0.3 + normalized * 0.7;
      const barHeight = height * (0.2 + normalized * 0.8);
      const y = height - barHeight;

      items.push({
        x: i * barWidth,
        y,
        w: barWidth - 1,
        h: barHeight,
        opacity: intensity,
      });
    }

    return items;
  }, [width, height, barCount]);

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
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient
              id="spectrogramGradient"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <Stop offset="0" stopColor="#7C3AED" stopOpacity="1" />
              <Stop offset="0.5" stopColor="#F59E0B" stopOpacity="1" />
              <Stop offset="1" stopColor="#EF4444" stopOpacity="1" />
            </LinearGradient>
          </Defs>

          {bars.map((bar, index) => (
            <Rect
              key={index}
              x={bar.x}
              y={bar.y}
              width={bar.w}
              height={bar.h}
              fill="url(#spectrogramGradient)"
              opacity={bar.opacity}
              rx={1}
            />
          ))}
        </Svg>
      </Animated.View>
      {sweeps && <Animated.View style={[styles.playhead, playheadStyle]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#0F172A",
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
