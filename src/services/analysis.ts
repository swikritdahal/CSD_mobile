import type { Recording } from "@/src/hooks/useCarRecorder";

export interface AnalysisResult {
  id: string;
}

const MOCK_DURATION_MS = 7000;

// TODO: replace the mock with the API: create the issue, upload recording.uri, then poll until
// it completes. Reject if it fails, and stop when the signal aborts.
export function analyzeRecording(
  recording: Recording,
  signal: AbortSignal,
): Promise<AnalysisResult> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve({ id: "mock" }), MOCK_DURATION_MS);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new Error("Analysis cancelled"));
    });
  });
}
