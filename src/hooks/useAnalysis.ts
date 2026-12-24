import { useCallback, useEffect, useRef, useState } from "react";

import type { Recording } from "@/src/hooks/useCarRecorder";
import { analyzeRecording, type AnalysisResult } from "@/src/services/analysis";

export type AnalysisStatus = "idle" | "analyzing" | "done" | "failed";

export function useAnalysis() {
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const analyze = useCallback(
    async (recording: Recording) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      setStatus("analyzing");

      try {
        const analysis = await analyzeRecording(recording, controller.signal);
        if (controller.signal.aborted) return;
        setResult(analysis);
        setStatus("done");
      } catch {
        if (!controller.signal.aborted) setStatus("failed");
      }
    },
    [],
  );

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    setResult(null);
    setStatus("idle");
  }, []);

  useEffect(() => () => controllerRef.current?.abort(), []);

  return { status, result, analyze, reset };
}
