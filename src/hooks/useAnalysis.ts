import { useCallback, useEffect, useRef, useState } from "react";

import type { Recording } from "@/src/hooks/useCarRecorder";
import { analyzeRecording } from "@/src/services/analysis";
import { ApiError, getErrorMessage } from "@/src/services/api";
import type { Analysis } from "@/src/types/analysis";

export type AnalysisStatus = "idle" | "analyzing" | "done" | "failed";

export interface AnalysisFailure {
  message: string;
  /** The API refused the recording itself, so sending it again won't help. */
  rejected: boolean;
}

function toFailure(error: unknown): AnalysisFailure {
  const reason = error instanceof ApiError ? error.field("sound") : undefined;
  return {
    message: reason ?? getErrorMessage(error),
    rejected: reason !== undefined,
  };
}

export function useAnalysis() {
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [result, setResult] = useState<Analysis | null>(null);
  const [failure, setFailure] = useState<AnalysisFailure | null>(null);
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
      } catch (error) {
        if (controller.signal.aborted) return;
        setFailure(toFailure(error));
        setStatus("failed");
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

  return { status, result, failure, analyze, reset };
}
