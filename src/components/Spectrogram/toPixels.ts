import type { SpectrogramData } from "@/src/types/spectrogram";

// The magma colormap, quiet to loud.
const STOPS = [
  [0, 0, 4],
  [28, 16, 68],
  [79, 18, 123],
  [129, 37, 129],
  [181, 54, 122],
  [229, 80, 100],
  [251, 135, 97],
  [254, 194, 135],
  [252, 253, 191],
];

/** One RGBA pixel per value, with the lowest frequency on the bottom row. */
export function toPixels({ values, minDb, maxDb }: SpectrogramData) {
  const height = values.length;
  const width = values[0]?.length ?? 0;
  const pixels = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    const row = values[height - 1 - y];
    for (let x = 0; x < width; x++) {
      const level = Math.min(
        1,
        Math.max(0, (row[x] - minDb) / (maxDb - minDb)),
      );
      const position = level * (STOPS.length - 1);
      const index = Math.min(Math.floor(position), STOPS.length - 2);
      const mix = position - index;
      const offset = (y * width + x) * 4;

      for (let channel = 0; channel < 3; channel++) {
        const from = STOPS[index][channel];
        const to = STOPS[index + 1][channel];
        pixels[offset + channel] = Math.round(from + (to - from) * mix);
      }
      pixels[offset + 3] = 255;
    }
  }

  return { pixels, width, height };
}
