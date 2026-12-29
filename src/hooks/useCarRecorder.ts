import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from "expo-audio";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { useSharedValue } from "react-native-reanimated";

import { createLevelReader } from "@/src/utils/soundLevel";

export const LEVEL_TICK_MS = 80;
export const LEVEL_COUNT = 14;

const RECORDING_OPTIONS = {
  ...RecordingPresets.HIGH_QUALITY,
  numberOfChannels: 1,
  isMeteringEnabled: true,
  // The API takes M4A but not WebM. A browser that can't record it uses its own default.
  web: { ...RecordingPresets.HIGH_QUALITY.web, mimeType: "audio/mp4" },
};

// The API rejects recordings longer than 30 seconds.
const MAX_DURATION_MS = 29500;

export interface Recording {
  uri: string;
  durationMs: number;
  levels: number[];
}

type Phase = "idle" | "starting" | "recording" | "stopping";
export type RecorderError = "permission" | "failed";

const silence = () => new Array<number>(LEVEL_COUNT).fill(0);

const tapFeedback = () => {
  if (Platform.OS !== "web") {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }
};

export function useCarRecorder() {
  const recorder = useAudioRecorder(RECORDING_OPTIONS);
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [recording, setRecording] = useState<Recording | null>(null);
  const [error, setError] = useState<RecorderError | null>(null);

  // Newest level first, so index doubles as distance from the car.
  const levels = useSharedValue<number[]>(silence());

  const phaseRef = useRef<Phase>("idle");
  const history = useRef<number[]>([]);
  const durationRef = useRef(0);

  const setPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const start = useCallback(async () => {
    if (phaseRef.current !== "idle") return;
    setPhase("starting");
    setError(null);

    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setError("permission");
        setPhase("idle");
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      setError("failed");
      setPhase("idle");
      return;
    }

    history.current = [];
    durationRef.current = 0;
    setElapsedMs(0);
    setRecording(null);
    tapFeedback();
    setPhase("recording");
  }, [recorder, setPhase]);

  const finish = useCallback(
    async (keep: boolean) => {
      if (phaseRef.current !== "recording") return;
      setPhase("stopping");
      tapFeedback();

      try {
        const { durationMillis } = recorder.getStatus();
        const durationMs = durationMillis || durationRef.current;
        await recorder.stop();
        // iOS plays through the quiet earpiece while recording is allowed.
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
        if (keep) {
          if (!recorder.uri) throw new Error("Recording has no file");
          setRecording({ uri: recorder.uri, durationMs, levels: history.current });
        }
      } catch {
        setError("failed");
      }

      levels.set(silence());
      setPhase("idle");
    },
    [recorder, levels, setPhase],
  );

  const discard = useCallback(() => {
    if (phaseRef.current === "recording") finish(false);
    else setRecording(null);
  }, [finish]);

  useEffect(() => {
    if (phase !== "recording") return;

    const reader = createLevelReader(recorder);
    const interval = setInterval(() => {
      const status = recorder.getStatus();
      const tooLong = status.durationMillis >= MAX_DURATION_MS;
      // A phone call or another app can end the recording.
      if (!status.isRecording || tooLong) {
        finish(true);
        return;
      }

      const previous = history.current[history.current.length - 1] ?? 0;
      const level = Math.max(reader.read(), previous * 0.75);
      history.current.push(level);
      durationRef.current = status.durationMillis;
      levels.set((current) => [level, ...current.slice(0, LEVEL_COUNT - 1)]);
      setElapsedMs(Math.floor(status.durationMillis / 1000) * 1000);
    }, LEVEL_TICK_MS);

    return () => {
      clearInterval(interval);
      reader.close();
    };
  }, [phase, recorder, levels, finish]);

  useEffect(
    () => () => {
      if (phaseRef.current !== "recording") return;
      try {
        recorder.stop().catch(() => {});
      } catch {
        // The native recorder may already be released on unmount.
      }
    },
    [recorder],
  );

  return {
    isRecording: phase === "recording",
    elapsedMs,
    recording,
    error,
    levels,
    start,
    stop: useCallback(() => finish(true), [finish]),
    discard,
  };
}
