import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Mic, Square } from "lucide-react-native";

import { colors } from "@/src/theme";

interface RecordButtonProps {
  onPress?: () => void;
  isRecording?: boolean;
}

export default function RecordButton({
  onPress,
  isRecording = false,
}: RecordButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={isRecording ? "Stop recording" : "Start recording"}
      style={({ pressed }) => [styles.outerCircle, pressed && styles.pressed]}
    >
      <View style={[styles.innerCircle, isRecording && styles.innerRecording]}>
        {isRecording ? (
          <Square size={24} color="#FFFFFF" fill="#FFFFFF" />
        ) : (
          <Mic size={32} color="#FFFFFF" />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outerCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },

  innerCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  innerRecording: {
    backgroundColor: colors.error,
  },

  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.96 }],
  },
});
