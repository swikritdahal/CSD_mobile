import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { type AnimatedStyle } from "react-native-reanimated";
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";

import { colors } from "@/src/theme";

import { CAR_PATH, HEADLIGHTS_PATH } from "./carPath";

const VIEW_BOX = "-68 -45 136 100";

const CAR_ASPECT_RATIO = 136 / 100;

interface CarProps {
  width: number;
  lightStyle: StyleProp<AnimatedStyle<ViewStyle>>;
}

export default function Car({ width, lightStyle }: CarProps) {
  const height = width / CAR_ASPECT_RATIO;

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} viewBox={VIEW_BOX}>
        <Path d={CAR_PATH} fill={colors.primaryDark} fillRule="evenodd" />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, lightStyle]}>
        <Svg width={width} height={height} viewBox={VIEW_BOX}>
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
    </View>
  );
}
