import { useCallback, useEffect, useState } from "react";

import { useSession } from "@/src/hooks/useSession";
import { getAnalysis, getRememberedAnalysis } from "@/src/services/analysis";
import { ApiError } from "@/src/services/api";
import type { Analysis } from "@/src/types/analysis";

type LoadStatus = "loading" | "loaded" | "unavailable" | "failed";

/**
 * `analysis` can be set while `status` isn't "loaded": a report opens with what the upload or the
 * list returned, and only the spectrogram is still missing.
 */
export function useReport(id?: string) {
  const signedIn = useSession().status === "signedIn";
  const [analysis, setAnalysis] = useState<Analysis | null>(() =>
    getRememberedAnalysis(id),
  );
  const [status, setStatus] = useState<LoadStatus>(
    analysis?.spectrogram ? "loaded" : "loading",
  );
  const [attempt, setAttempt] = useState(0);

  const canLoad = signedIn && id !== undefined && status === "loading";

  useEffect(() => {
    if (!canLoad) return;
    let active = true;
    getAnalysis(id).then(
      (loaded) => {
        if (!active) return;
        setAnalysis(loaded);
        setStatus("loaded");
      },
      (error) => {
        if (!active) return;
        const gone = error instanceof ApiError && error.status < 500;
        setStatus(gone ? "unavailable" : "failed");
      },
    );
    return () => {
      active = false;
    };
  }, [id, canLoad, attempt]);

  const reload = useCallback(() => {
    setStatus("loading");
    setAttempt((current) => current + 1);
  }, []);

  return {
    analysis,
    // Only the owner can fetch an analysis, so there is nothing to wait for without an account.
    status: status === "loading" && !canLoad ? "unavailable" : status,
    reload,
  };
}
