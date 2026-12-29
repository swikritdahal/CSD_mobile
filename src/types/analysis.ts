import type { SpectrogramData } from "@/src/types/spectrogram";

export type Category = "healthy" | "needs_attention" | "critical" | "invalid";
export type AnalysisState = "pending" | "processing" | "completed" | "failed";

export interface Cause {
  title: string;
  description: string;
  /** From 0 to 1. Null when the model left it out. */
  confidence: number | null;
}

export interface Analysis {
  id: string;
  title: string;
  createdAt: Date;
  state: AnalysisState;
  category: Category | null;
  mostLikelyCause: Cause | null;
  otherPossibilities: Cause[];
  explanation: string;
  whatYouCanDo: string[];
  spectrogram: SpectrogramData | null;
}
