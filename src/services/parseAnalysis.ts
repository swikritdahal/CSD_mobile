import type {
  Analysis,
  AnalysisState,
  Category,
  Cause,
} from "@/src/types/analysis";
import type { SpectrogramData } from "@/src/types/spectrogram";

export interface ApiSpectrogram {
  rows: number;
  cols: number;
  duration: number;
  data: string;
}

export interface ApiAnalysis {
  id: number | string;
  title?: string;
  status: number;
  description: unknown;
  created_at: string;
  spectrogram?: ApiSpectrogram | null;
}

const STATES: Record<number, AnalysisState> = {
  1: "pending",
  2: "processing",
  3: "completed",
  4: "failed",
};
const CATEGORIES = ["healthy", "needs_attention", "critical", "invalid"];
const MIN_DB = -80;

type Fields = Record<string, unknown>;

const toFields = (value: unknown) =>
  (value && typeof value === "object" ? value : {}) as Fields;
const toText = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";
const toList = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];

function toCause(value: unknown): Cause | null {
  const { title, description, confidence } = toFields(value);
  if (!toText(title)) return null;
  return {
    title: toText(title),
    description: toText(description),
    confidence:
      typeof confidence === "number"
        ? Math.min(1, Math.max(0, confidence))
        : null,
  };
}

function toSpectrogram(value?: ApiSpectrogram | null): SpectrogramData | null {
  if (!value?.data || !value.rows || !value.cols) return null;
  const { rows, cols, duration, data } = value;
  const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
  if (bytes.length !== rows * cols) return null;

  const values = Array.from({ length: rows }, (_, row) =>
    Array.from(
      bytes.subarray(row * cols, (row + 1) * cols),
      (byte) => MIN_DB - (byte / 255) * MIN_DB,
    ),
  );
  return { values, minDb: MIN_DB, maxDb: 0, durationSec: duration };
}

/** An AI model writes `description` and the API doesn't validate it, so any field in it can be missing. */
export function parseAnalysis(analysis: ApiAnalysis): Analysis {
  const { category, description } = toFields(analysis.description);
  const result = toFields(description);
  const cause = toCause(result.most_likely_cause);

  return {
    id: String(analysis.id),
    title: toText(analysis.title) || cause?.title || "Untitled recording",
    // Date only has to accept milliseconds, and the API sends microseconds.
    createdAt: new Date(analysis.created_at.replace(/(\.\d{3})\d+/, "$1")),
    state: STATES[analysis.status] ?? "processing",
    category: CATEGORIES.includes(category as string)
      ? (category as Category)
      : null,
    mostLikelyCause: cause,
    otherPossibilities: toList(result.other_possibilities)
      .map(toCause)
      .filter((item) => item !== null),
    explanation: toText(result.explanation),
    whatYouCanDo: toList(result.what_you_can_do).map(toText).filter(Boolean),
    spectrogram: toSpectrogram(analysis.spectrogram),
  };
}
