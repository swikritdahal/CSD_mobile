import type { Recording } from "@/src/hooks/useCarRecorder";
import { ApiError, publicRequest, request } from "@/src/services/api";
import { parseAnalysis, type ApiAnalysis } from "@/src/services/parseAnalysis";
import { openRecording, saveRecording } from "@/src/services/recordingFile";
import { getTokens } from "@/src/services/session";
import type { Analysis } from "@/src/types/analysis";

// The analysis runs during the upload request, and the AI step alone can take 60 seconds.
const UPLOAD_TIMEOUT_MS = 120000;
// A recording can be up to 10 MB.
const AUDIO_TIMEOUT_MS = 60000;

interface SoundResponse {
  title: string;
  analyses: ApiAnalysis[];
}

interface Page<T> {
  next: string | null;
  results: T[];
}

// The report opens from this, because a guest can't fetch an analysis again.
let lastOpened: Analysis | null = null;

export function rememberAnalysis(analysis: Analysis) {
  lastOpened = analysis;
}

export function getRememberedAnalysis(id?: string) {
  return lastOpened?.id === id ? lastOpened : null;
}

// The clip behind the latest report, which is still on the phone.
let lastClip: { analysisId: string; recording: Recording } | null = null;

export function rememberRecording(analysisId: string, recording: Recording) {
  lastClip = { analysisId, recording };
}

export function getRememberedRecording(analysisId?: string) {
  return lastClip?.analysisId === analysisId ? lastClip?.recording : undefined;
}

export async function analyzeRecording(
  recording: Recording,
  signal: AbortSignal,
): Promise<Analysis> {
  const body = new FormData();
  body.append("sound", await openRecording(recording.uri), "recording.m4a");
  const options = {
    method: "POST",
    body,
    signal,
    timeoutMs: UPLOAD_TIMEOUT_MS,
  } as const;

  let sound: SoundResponse;
  try {
    sound = await request<SoundResponse>("/sounds/", options);
  } catch (error) {
    // Uploading works without an account, so a session that just ended doesn't stop it.
    const sessionEnded =
      error instanceof ApiError && error.status === 401 && !getTokens();
    if (!sessionEnded) throw error;
    sound = await publicRequest<SoundResponse>("/sounds/", options);
  }

  const [analysis] = sound.analyses;
  if (!analysis) throw new Error("The sound came back without an analysis");
  return parseAnalysis({ ...analysis, title: sound.title });
}

export async function getAnalysis(id: string) {
  const path = `/analyses/${encodeURIComponent(id)}/`;
  return parseAnalysis(await request<ApiAnalysis>(path));
}

/** Saves a temporary copy to play, because the server can't stream it. Returns its uri. */
export async function downloadRecording(id: string, signal: AbortSignal) {
  const { bytes, type } = await request<{ bytes: ArrayBuffer; type: string }>(
    `/analyses/${encodeURIComponent(id)}/audio/`,
    {
      signal,
      timeoutMs: AUDIO_TIMEOUT_MS,
      read: async (response) => ({
        bytes: await response.arrayBuffer(),
        type: response.headers.get("Content-Type") ?? "",
      }),
    },
  );
  return saveRecording(bytes, type);
}

export async function listAnalyses(page: number) {
  const { next, results } = await request<Page<ApiAnalysis>>(
    `/analyses/?page=${page}`,
  );
  return { analyses: results.map(parseAnalysis), hasMore: next !== null };
}
