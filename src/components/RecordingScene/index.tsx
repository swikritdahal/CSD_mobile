import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";

import { LEVEL_COUNT, LEVEL_TICK_MS } from "@/src/hooks/useCarRecorder";
import { colors } from "@/src/theme";

import { CAR_PATH, HEADLIGHTS_PATH } from "./carPath";

const SIZE = 340;
const CENTER = SIZE / 2;

// The still illustration draws its 612px artwork at 340px, so the scene starts at the
// same size and grows from it.
const ARTWORK_SCALE = 340 / 612;
const LIVE_SCALE = 0.84;
const START_SCALE = ARTWORK_SCALE / LIVE_SCALE;

const RING_RADII = [66, 86, 105, 125].map((r) => r * LIVE_SCALE);
const RING_GAP = 28;
// The innermost ring would cross the wheels, so its lower arc is shorter, as in the artwork.
const INNER_LOWER_GAP = 58;

const BAR_START = 62;
const BAR_STEP = 7.5;
const BAR_MAX_HEIGHT = 46;

const CAR_WIDTH = 136 * LIVE_SCALE;
const CAR_HEIGHT = 100 * LIVE_SCALE;

type Levels = SharedValue<number[]>;

const tick = { duration: LEVEL_TICK_MS, easing: Easing.linear };

function ringPath(index: number) {
  const r = RING_RADII[index];
  const arc = (side: 1 | -1, gap: number) => {
    const angle = (gap * Math.PI) / 180;
    const x = r * Math.cos(angle);
    const y = CENTER + side * r * Math.sin(angle);
    const sweep = side < 0 ? 1 : 0;
    return `M${CENTER - x} ${y}A${r} ${r} 0 0 ${sweep} ${CENTER + x} ${y}`;
  };
  return arc(-1, RING_GAP) + arc(1, index === 0 ? INNER_LOWER_GAP : RING_GAP);
}

function Ring({ index, levels }: { index: number; levels: Levels }) {
  // Outer rings read older levels, so each sound ripples away from the car.
  const delay = index * 3;

  const style = useAnimatedStyle(() => {
    const level = levels.get()[delay] ?? 0;
    return {
      opacity: withTiming(0.2 + level * 0.8, tick),
      transform: [{ scale: withTiming(1 + level * 0.09, tick) }],
    };
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Svg width={SIZE} height={SIZE}>
        <Path
          d={ringPath(index)}
          stroke={colors.primary}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    </Animated.View>
  );
}

function Bar({
  index,
  side,
  levels,
}: {
  index: number;
  side: 1 | -1;
  levels: Levels;
}) {
  const reach = 1 - (index / LEVEL_COUNT) * 0.55;

  const style = useAnimatedStyle(() => {
    const level = levels.get()[index] ?? 0;
    return {
      height: withTiming(3 + level * reach * BAR_MAX_HEIGHT, tick),
      opacity: withTiming(reach * (0.45 + level * 0.55), tick),
    };
  });

  return (
    <View
      style={[
        styles.barSlot,
        { left: CENTER + side * (BAR_START + index * BAR_STEP) - 1.5 },
      ]}
    >
      <Animated.View style={[styles.bar, style]} />
    </View>
  );
}

interface RecordingSceneProps {
  active: boolean;
  levels: Levels;
}

export default function RecordingScene({ active, levels }: RecordingSceneProps) {
  const reducedMotion = useReducedMotion();
  const entrance = useSharedValue(0);
  const lights = useSharedValue(0);
  const shakeX = useSharedValue(0);
  const shakeY = useSharedValue(0);

  useEffect(() => {
    entrance.set(
      withTiming(active ? 1 : 0, {
        duration: active ? 520 : 320,
        easing: Easing.out(Easing.cubic),
      }),
    );

    if (!active) {
      lights.set(withTiming(0, { duration: 200 }));
    } else if (reducedMotion) {
      lights.set(withTiming(1, { duration: 400 }));
    } else {
      // Ignition: two weak flickers before the headlights catch.
      lights.set(
        withDelay(
          250,
          withSequence(
            withTiming(0.7, { duration: 60 }),
            withTiming(0.1, { duration: 90 }),
            withTiming(0.8, { duration: 60 }),
            withTiming(0.2, { duration: 140 }),
            withTiming(1, { duration: 260 }),
          ),
        ),
      );
    }
  }, [active, reducedMotion, entrance, lights]);

  const engine = useFrameCallback(({ timeSinceFirstFrame: t }) => {
    const strength = 0.25 + (levels.get()[0] ?? 0) * 1.6;
    shakeX.set(Math.sin(t * 0.071) * strength * 0.6);
    shakeY.set(Math.sin(t * 0.113) * strength);
  }, false);

  useEffect(() => {
    engine.setActive(active && !reducedMotion);
  }, [active, reducedMotion, engine]);

  const sceneStyle = useAnimatedStyle(() => ({
    opacity: entrance.get(),
    transform: [
      { scale: START_SCALE + (1 - START_SCALE) * entrance.get() },
    ],
  }));

  const carStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: shakeX.get() },
      { translateY: shakeY.get() },
    ],
  }));

  const lightStyle = useAnimatedStyle(() => ({
    opacity: withTiming(
      lights.get() * (0.55 + (levels.get()[0] ?? 0) * 0.45),
      { duration: 50 },
    ),
  }));

  return (
    <Animated.View style={[styles.scene, sceneStyle]} pointerEvents="none">
      {RING_RADII.map((_, index) => (
        <Ring key={index} index={index} levels={levels} />
      ))}

      {Array.from({ length: LEVEL_COUNT }, (_, index) => (
        <React.Fragment key={index}>
          <Bar index={index} side={-1} levels={levels} />
          <Bar index={index} side={1} levels={levels} />
        </React.Fragment>
      ))}

      <Animated.View style={[styles.car, carStyle]}>
        <Svg width={CAR_WIDTH} height={CAR_HEIGHT} viewBox="-68 -45 136 100">
          <Path d={CAR_PATH} fill={colors.primaryDark} fillRule="evenodd" />
        </Svg>
        <Animated.View style={[StyleSheet.absoluteFill, lightStyle]}>
          <Svg width={CAR_WIDTH} height={CAR_HEIGHT} viewBox="-68 -45 136 100">
            <Defs>
              <RadialGradient id="glow">
                <Stop offset="0" stopColor={colors.golden} stopOpacity={0.75} />
                <Stop offset="1" stopColor={colors.golden} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx={-41} cy={5} rx={30} ry={26} fill="url(#glow)" />
            <Ellipse cx={41} cy={5} rx={30} ry={26} fill="url(#glow)" />
            <Path d={HEADLIGHTS_PATH} fill={colors.goldenLight} />
          </Svg>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scene: {
    position: "absolute",
    width: SIZE,
    height: SIZE,
  },

  barSlot: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 3,
    justifyContent: "center",
  },

  bar: {
    width: 3,
    borderRadius: 1.5,
    backgroundColor: colors.primary,
  },

  car: {
    position: "absolute",
    left: CENTER - CAR_WIDTH / 2,
    top: CENTER - 45 * LIVE_SCALE,
    width: CAR_WIDTH,
    height: CAR_HEIGHT,
  },
});
