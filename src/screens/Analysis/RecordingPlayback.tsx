import React, { type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import ClipPlayer from "@/src/components/ClipPlayer";
import { usePlayback } from "@/src/hooks/usePlayback";
import type { ReportRecording } from "@/src/hooks/useReportRecording";
import { spacing } from "@/src/theme";

interface RecordingPlaybackProps {
  recording: ReportRecording;
  /** Draws the spectrogram, with a line at `progress` once playback has started. */
  children: (progress?: number) => ReactNode;
}

// Separate from the screen, so that playing only re-renders this part of the report.
export default function RecordingPlayback({
  recording,
  children,
}: RecordingPlaybackProps) {
  const playback = usePlayback(recording);
  const { progress } = playback;

  return (
    <>
      <View style={styles.player}>
        <ClipPlayer
          recording={recording}
          playback={playback}
          loading={recording.uri === null}
        />
      </View>
      {children(progress > 0 && progress < 1 ? progress : undefined)}
    </>
  );
}

const styles = StyleSheet.create({
  player: {
    marginBottom: spacing.md,
  },
});
