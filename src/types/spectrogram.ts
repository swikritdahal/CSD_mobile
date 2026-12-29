export interface SpectrogramData {
  /**
   * Loudness in dB, as `values[frequencyBin][timeFrame]` with the lowest frequency first.
   * Same layout as librosa's `power_to_db(melspectrogram(...))`, so it can be sent as plain JSON.
   */
  values: number[][];
  minDb: number;
  maxDb: number;
  durationSec: number;
}
