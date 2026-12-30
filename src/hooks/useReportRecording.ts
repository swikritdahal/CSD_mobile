import { useCallback, useEffect, useMemo, useState } from "react";

import { useSession } from "@/src/hooks/useSession";
import {
  downloadRecording,
  getRememberedRecording,
} from "@/src/services/analysis";
import { ApiError } from "@/src/services/api";
import { deleteRecording } from "@/src/services/recordingFile";
import type { SpectrogramData } from "@/src/types/spectrogram";

export interface ReportRecording {
  /** Null while the recording is downloading. */
  uri: string | null;
  durationMs: number;
  levels: number[];
}

type DownloadStatus = "loading" | "loaded" | "unavailable" | "failed";

/** The average loudness of each time frame, where the loudest frame is 1. */
function toLevels({ values, minDb, maxDb }: SpectrogramData) {
  const frames = values[0].map((_, frame) => {
    const total = values.reduce((sum, row) => sum + row[frame] - minDb, 0);
    return total / values.length / (maxDb - minDb);
  });
  const loudest = Math.max(...frames);
  return loudest > 0 ? frames.map((level) => level / loudest) : frames;
}

/**
 * The clip that is still on the phone, or else a download of the original. The API doesn't send the
 * duration and loudness of a download, so those come from the spectrogram.
 */
export function useReportRecording(
  id?: string,
  spectrogram?: SpectrogramData | null,
) {
  const signedIn = useSession().status === "signedIn";
  const [local] = useState(() => getRememberedRecording(id));
  const [uri, setUri] = useState<string | null>(null);
  const [status, setStatus] = useState<DownloadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  const canDownload = !local && signedIn && !!spectrogram;

  useEffect(() => {
    if (!canDownload || id === undefined) return;
    const controller = new AbortController();
    let saved: string | null = null;
    downloadRecording(id, controller.signal).then(
      (downloaded) => {
        if (controller.signal.aborted) {
          deleteRecording(downloaded);
          return;
        }
        saved = downloaded;
        setUri(downloaded);
        setStatus("loaded");
      },
      (error) => {
        if (controller.signal.aborted) return;
        const gone = error instanceof ApiError && error.status < 500;
        setStatus(gone ? "unavailable" : "failed");
      },
    );
    return () => {
      controller.abort();
      if (saved) deleteRecording(saved);
    };
  }, [id, canDownload, attempt]);

  const reload = useCallback(() => {
    setStatus("loading");
    setAttempt((current) => current + 1);
  }, []);

  const downloaded = useMemo<ReportRecording | null>(() => {
    if (!canDownload || !spectrogram) return null;
    if (status === "unavailable" || status === "failed") return null;
    return {
      uri,
      durationMs: spectrogram.durationSec * 1000,
      levels: toLevels(spectrogram),
    };
  }, [canDownload, spectrogram, status, uri]);

  return {
    recording: local ?? downloaded,
    failed: canDownload && status === "failed",
    reload,
  };
}
