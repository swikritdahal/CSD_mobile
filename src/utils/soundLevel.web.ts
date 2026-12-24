import type { AudioRecorder } from "expo-audio";

import { normalizeDb } from "./soundLevel.shared";

// expo-audio has no metering on web, so the level is measured from the recorder's own stream.
export function createLevelReader(recorder: AudioRecorder) {
  const { mediaRecorder } = recorder as unknown as {
    mediaRecorder: MediaRecorder | null;
  };
  if (!mediaRecorder) return { read: () => 0, close: () => {} };

  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  context.createMediaStreamSource(mediaRecorder.stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);

  return {
    read: () => {
      analyser.getFloatTimeDomainData(samples);
      const sum = samples.reduce((total, sample) => total + sample * sample, 0);
      return normalizeDb(20 * Math.log10(Math.sqrt(sum / samples.length)));
    },
    close: () => {
      context.close();
    },
  };
}
