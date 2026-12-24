import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Line } from "react-native-svg";

import Car from "@/src/components/Car";
import type { AnalysisStatus } from "@/src/hooks/useAnalysis";
import { colors } from "@/src/theme";

const SIZE = 260;
const CENTER = SIZE / 2;
const TICK_COUNT = 60;
const TICK_ANGLE = 360 / TICK_COUNT;
const TAIL_COUNT = 22;
const LAP_MS = 1800;
const CAR_WIDTH = 124;
const TICK_LENGTH = 14;
const TICK_WIDTH = 3;
const FILL_MS = 560;

function Tick({
  index,
  color,
  opacity = 1,
}: {
  index: number;
  color: string;
  opacity?: number;
}) {
  const angle = (index * TICK_ANGLE * Math.PI) / 180;
  const outer = CENTER - 4;
  const inner = outer - TICK_LENGTH;

  return (
    <Line
      x1={CENTER + inner * Math.sin(angle)}
      y1={CENTER - inner * Math.cos(angle)}
      x2={CENTER + outer * Math.sin(angle)}
      y2={CENTER - outer * Math.cos(angle)}
      stroke={color}
      strokeWidth={TICK_WIDTH}
      strokeLinecap="round"
      opacity={opacity}
    />
  );
}

// A View instead of an SVG line, because opacity on 60 Views animates without redrawing the dial.
function FillTick({
  index,
  start,
  fill,
}: {
  index: number;
  start: SharedValue<number>;
  fill: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const order = (index - start.get() + TICK_COUNT) % TICK_COUNT;
    return { opacity: Math.min(1, Math.max(0, fill.get() - order)) };
  });

  return (
    <Animated.View
      style={[
        styles.fillSlot,
        { transform: [{ rotate: `${index * TICK_ANGLE}deg` }] },
        style,
      ]}
    >
      <View style={styles.fillTick} />
    </Animated.View>
  );
}

interface GaugeSpinnerProps {
  status: Exclude<AnalysisStatus, "idle">;
}

export default function GaugeSpinner({ status }: GaugeSpinnerProps) {
  const reducedMotion = useReducedMotion();
  const turn = useSharedValue(0);
  const glow = useSharedValue(0.3);
  const tail = useSharedValue(1);
  const fillStart = useSharedValue(0);
  const fill = useSharedValue(0);

  useEffect(() => {
    if (status === "done") {
      // The dial fills from wherever the sweep is, then the headlights flash.
      const head = Math.floor(turn.get()) % TICK_COUNT;
      cancelAnimation(turn);
      turn.set(head);
      fillStart.set(head);
      tail.set(withTiming(0, { duration: FILL_MS }));
      fill.set(
        withTiming(TICK_COUNT, {
          duration: FILL_MS,
          easing: Easing.inOut(Easing.quad),
        }),
      );
      glow.set(
        reducedMotion
          ? 1
          : withDelay(
              FILL_MS - 80,
              withSequence(
                withTiming(0.1, { duration: 80 }),
                withTiming(1, { duration: 120 }),
              ),
            ),
      );
      return;
    }

    if (status === "failed") {
      glow.set(withTiming(0, { duration: 300 }));
      return;
    }

    // A slow glow stays on with reduced motion, so the screen never looks frozen.
    glow.set(
      withRepeat(
        withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
        -1,
        true,
        undefined,
        ReduceMotion.Never,
      ),
    );
    fill.set(0);
    tail.set(1);
    if (!reducedMotion) {
      turn.set(0);
      turn.set(
        withRepeat(
          withTiming(TICK_COUNT, { duration: LAP_MS, easing: Easing.linear }),
          -1,
        ),
      );
    }
  }, [status, reducedMotion, glow, turn, tail, fill, fillStart]);

  // Whole steps keep the lit ticks exactly on top of the dial's ticks.
  const tailStyle = useAnimatedStyle(() => ({
    opacity: tail.get(),
    transform: [{ rotate: `${Math.floor(turn.get()) * TICK_ANGLE}deg` }],
  }));

  const lightStyle = useAnimatedStyle(() => ({ opacity: glow.get() }));

  return (
    <View style={styles.dial}>
      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        {Array.from({ length: TICK_COUNT }, (_, i) => (
          <Tick key={i} index={i} color={colors.disabled} />
        ))}
      </Svg>

      {status !== "failed" && !reducedMotion && (
        <Animated.View style={[StyleSheet.absoluteFill, tailStyle]}>
          <Svg width={SIZE} height={SIZE}>
            {Array.from({ length: TAIL_COUNT }, (_, i) => (
              <Tick
                key={i}
                index={-i}
                color={i === 0 ? colors.golden : colors.primary}
                opacity={1 - i / TAIL_COUNT}
              />
            ))}
          </Svg>
        </Animated.View>
      )}

      {status === "done" &&
        Array.from({ length: TICK_COUNT }, (_, i) => (
          <FillTick key={i} index={i} start={fillStart} fill={fill} />
        ))}

      <Car width={CAR_WIDTH} lightStyle={lightStyle} />
    </View>
  );
}

const styles = StyleSheet.create({
  dial: {
    width: SIZE,
    height: SIZE,
    alignItems: "center",
    justifyContent: "center",
  },

  fillSlot: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
  },

  // The SVG ticks have round caps that reach past their ends by half the width.
  fillTick: {
    marginTop: 4 - TICK_WIDTH / 2,
    width: TICK_WIDTH,
    height: TICK_LENGTH + TICK_WIDTH,
    borderRadius: TICK_WIDTH / 2,
    backgroundColor: colors.primary,
  },
});
