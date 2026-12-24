import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedReaction,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { colors, fontFamilies } from "@/src/theme";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface CircularProgressProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  animated?: boolean;
  delay?: number;
}

export default function CircularProgress({
  percentage,
  size = 80,
  strokeWidth = 6,
  color = colors.success,
  trackColor = colors.surfaceSecondary,
  animated = false,
  delay = 0,
}: CircularProgressProps) {
  const clamped = Math.min(Math.max(percentage, 0), 100);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const reducedMotion = useReducedMotion();
  // Fixed at mount, so turning the prop off mid-count doesn't cut it short.
  const [countsUp] = useState(animated && !reducedMotion);
  const [shown, setShown] = useState(countsUp ? 0 : clamped);
  const value = useSharedValue(countsUp ? 0 : clamped);

  useEffect(() => {
    value.set(
      countsUp
        ? withDelay(
            delay,
            withTiming(clamped, {
              duration: 900,
              easing: Easing.out(Easing.cubic),
            }),
          )
        : clamped,
    );
  }, [value, countsUp, delay, clamped]);

  useAnimatedReaction(
    () => Math.round(value.get()),
    (current, previous) => {
      if (current !== previous) scheduleOnRN(setShown, current);
    },
  );

  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - value.get() / 100),
  }));

  return (
    <View
      style={[styles.container, { width: size, height: size }]}
      accessible
      accessibilityLabel={`${clamped}%`}
    >
      <Svg width={size} height={size} style={styles.ring}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={[circumference, circumference]}
          fill="none"
          animatedProps={arcProps}
        />
      </Svg>

      <Text style={[styles.label, { fontSize: size * 0.225 }]}>{shown}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },

  // Starts the arc at 12 o'clock.
  ring: {
    position: "absolute",
    transform: [{ rotate: "-90deg" }],
  },

  label: {
    fontFamily: fontFamilies.bold,
    color: colors.text.primary,
  },
});
