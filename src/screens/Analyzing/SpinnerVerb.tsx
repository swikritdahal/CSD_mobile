import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutUp,
  useReducedMotion,
} from "react-native-reanimated";

import { colors, fontFamilies } from "@/src/theme";

const VERB_INTERVAL_MS = 2200;

const VERBS = [
  "Analyzing",
  "Decoding",
  "Evaluating",
  "Assessing",
  "Examining",
  "Probing",
];

export default function SpinnerVerb({ done }: { done: boolean }) {
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (done) return;
    const interval = setInterval(
      () => setIndex((current) => (current + 1) % VERBS.length),
      VERB_INTERVAL_MS,
    );
    return () => clearInterval(interval);
  }, [done]);

  return (
    <View
      style={styles.slot}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={done ? "Analysis ready" : "Analyzing your recording"}
    >
      <Animated.View
        key={done ? "done" : index}
        entering={(reducedMotion ? FadeIn : FadeInDown).duration(260)}
        exiting={(reducedMotion ? FadeOut : FadeOutUp).duration(200)}
        style={styles.verbRow}
      >
        <Text style={styles.verb}>{done ? "Done" : `${VERBS[index]}…`}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    width: "100%",
    height: 44,
  },

  verbRow: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },

  verb: {
    fontFamily: fontFamilies.italic,
    fontSize: 32,
    lineHeight: 40,
    color: colors.primaryDark,
  },
});
