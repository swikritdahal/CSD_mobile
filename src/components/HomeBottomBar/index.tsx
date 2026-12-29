import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ClipboardList, LogIn, LogOut, Trash2 } from "lucide-react-native";

import RecordButton from "@/src/components/RecordButton";
import { useSession } from "@/src/hooks/useSession";
import { signOut } from "@/src/services/auth";
import { colors, fontFamilies, spacing } from "@/src/theme";

interface HomeBottomBarProps {
  onRecord?: () => void;
  onDiscard?: () => void;
  isRecording?: boolean;
}

export default function HomeBottomBar({
  onRecord,
  onDiscard,
  isRecording = false,
}: HomeBottomBarProps) {
  const signedIn = useSession().status === "signedIn";
  const AccountIcon = signedIn ? LogOut : LogIn;

  const handleHistory = () => {
    router.push("/history");
  };

  const handleAccount = () => {
    if (signedIn) signOut();
    router.push("/sign-in");
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.dock}>
        <View style={styles.content}>
          {onDiscard ? (
            <Pressable style={styles.sideButton} onPress={onDiscard}>
              <Trash2 size={24} color={colors.text.secondary} />
              <Text style={styles.label}>Discard</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.sideButton} onPress={handleHistory}>
              <ClipboardList size={24} color={colors.text.secondary} />
              <Text style={styles.label}>History</Text>
            </Pressable>
          )}

          <View style={styles.recordButton}>
            <RecordButton onPress={onRecord} isRecording={isRecording} />
          </View>

          <Pressable
            style={[styles.sideButton, isRecording && styles.hidden]}
            onPress={handleAccount}
            disabled={isRecording}
          >
            <AccountIcon size={24} color={colors.text.secondary} />
            <Text style={styles.label}>
              {signedIn ? "Logout" : "Sign in"}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },

  dock: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#FFFFFF",
    borderRadius: 32,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 10,
  },

  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },

  sideButton: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    minWidth: 64,
  },

  hidden: {
    opacity: 0,
  },

  recordButton: {
    marginTop: -44,
  },

  label: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: colors.text.secondary,
  },
});
