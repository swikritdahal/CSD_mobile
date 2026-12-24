import React, { type ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

interface RevealProps {
  active: boolean;
  delay: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export default function Reveal({ active, delay, style, children }: RevealProps) {
  const entering = FadeInDown.delay(delay).duration(420);

  return (
    <Animated.View entering={active ? entering : undefined} style={style}>
      {children}
    </Animated.View>
  );
}
