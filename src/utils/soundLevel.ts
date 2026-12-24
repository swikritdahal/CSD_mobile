import type { AudioRecorder } from "expo-audio";

import { FLOOR_DB, normalizeDb } from "./soundLevel.shared";

export function createLevelReader(recorder: AudioRecorder) {
  return {
    read: () => normalizeDb(recorder.getStatus().metering ?? FLOOR_DB),
    close: () => {},
  };
}
