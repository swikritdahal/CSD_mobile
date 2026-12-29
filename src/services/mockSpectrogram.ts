import type { SpectrogramData } from "@/src/types/spectrogram";

const BINS = 128;
const FRAMES_PER_SEC = 27;
const MAX_FREQUENCY_HZ = 8000;
const MIN_DB = -80;
const MAX_DB = 0;

interface Layer {
  hz: number;
  db: number;
  /** Set for noise spread around `hz`. Without it, the layer is a pure tone. */
  bandwidthHz?: number;
  /** Overtones at multiples of `hz`, each `rolloffDb` quieter than the last. */
  harmonics?: number;
  rolloffDb?: number;
  /** Pitch bend, as a fraction of `hz`. */
  wobble?: number;
  wobblesPerSec?: number;
  /** Repeats as short hits instead of sounding continuously. */
  hitsPerSec?: number;
  decay?: number;
  /** When the layer can be heard, in seconds. */
  active?: [start: number, end: number][];
}

interface Sound {
  durationSec: number;
  floorDb?: number;
  layers: Layer[];
}

// A four-cylinder engine at 780 rpm fires 26 times a second.
const engine = (overrides: Partial<Layer> = {}): Layer => ({
  hz: 26,
  db: -5,
  harmonics: 20,
  rolloffDb: 1.6,
  wobble: 0.03,
  wobblesPerSec: 0.15,
  ...overrides,
});

const DEFAULT_ID = "1";

// Keyed by the ids of the mock recordings in the History screen.
const SOUNDS: Record<string, Sound> = {
  // Engine idle hum
  "1": {
    durationSec: 15,
    layers: [
      engine(),
      { hz: 3600, bandwidthHz: 1300, db: -36, hitsPerSec: 6.5, decay: 5 },
    ],
  },
  // Metallic clicking
  "2": {
    durationSec: 12,
    layers: [
      engine({ db: -14 }),
      { hz: 4500, bandwidthHz: 1800, db: -10, hitsPerSec: 2.5, decay: 14 },
      { hz: 2900, db: -8, hitsPerSec: 2.5, decay: 8 },
    ],
  },
  // High-pitched squeal
  "3": {
    durationSec: 10,
    layers: [
      engine({ db: -14 }),
      {
        hz: 2600,
        db: -3,
        harmonics: 3,
        rolloffDb: 9,
        wobble: 0.05,
        wobblesPerSec: 0.5,
        active: [[1.5, 8.5]],
      },
    ],
  },
  // Engine knocking sound
  "4": {
    durationSec: 14,
    layers: [
      engine({ db: -10 }),
      { hz: 700, bandwidthHz: 600, db: -6, hitsPerSec: 3.2, decay: 8 },
      { hz: 2200, bandwidthHz: 900, db: -26, hitsPerSec: 3.2, decay: 12 },
    ],
  },
  // Brake squeal
  "5": {
    durationSec: 8,
    layers: [
      { hz: 150, bandwidthHz: 250, db: -22 },
      {
        hz: 3400,
        db: -2,
        harmonics: 2,
        rolloffDb: 10,
        wobble: 0.015,
        wobblesPerSec: 1.5,
        active: [
          [1, 2.8],
          [4.2, 7],
        ],
      },
    ],
  },
  // Idle vibration
  "6": {
    durationSec: 16,
    layers: [engine({ db: -2, harmonics: 10, wobble: 0.12, wobblesPerSec: 0.4 })],
  },
  // Exhaust rattle
  "7": {
    durationSec: 13,
    layers: [
      engine({ db: -8 }),
      {
        hz: 2400,
        bandwidthHz: 1500,
        db: -14,
        hitsPerSec: 9,
        decay: 4,
        active: [
          [0.8, 3.6],
          [5.5, 7.5],
          [9.2, 12.4],
        ],
      },
    ],
  },
  // Transmission whine
  "8": {
    durationSec: 18,
    layers: [
      engine({ db: -12 }),
      {
        hz: 900,
        db: -4,
        harmonics: 6,
        rolloffDb: 5,
        wobble: 0.3,
        wobblesPerSec: 0.08,
      },
    ],
  },
  // Fan belt chirp
  "9": {
    durationSec: 9,
    layers: [
      engine({ db: -12 }),
      {
        hz: 3800,
        db: -5,
        harmonics: 2,
        rolloffDb: 8,
        wobble: 0.12,
        wobblesPerSec: 1.8,
        hitsPerSec: 1.8,
        decay: 6,
      },
    ],
  },
  // Coolant hiss
  "10": {
    durationSec: 11,
    layers: [
      engine({ db: -20 }),
      { hz: 6200, bandwidthHz: 2200, db: -20, active: [[2, 11]] },
    ],
  },
  // Air filter noise
  "11": {
    durationSec: 12,
    layers: [
      engine({ db: -12 }),
      { hz: 900, bandwidthHz: 700, db: -18, hitsPerSec: 0.7, decay: 1.5 },
    ],
  },
  // Starter motor grind
  "12": {
    durationSec: 6,
    layers: [
      {
        hz: 420,
        db: -4,
        harmonics: 14,
        rolloffDb: 2,
        wobble: 0.08,
        wobblesPerSec: 3,
        active: [[0.6, 3.4]],
      },
      { hz: 3000, bandwidthHz: 2600, db: -18, active: [[0.6, 3.4]] },
      engine({ db: -8, active: [[3.6, 6]] }),
    ],
  },
  // Steering pump whine
  "13": {
    durationSec: 10,
    layers: [
      engine({ db: -14 }),
      {
        hz: 550,
        db: -5,
        harmonics: 8,
        rolloffDb: 3.5,
        wobble: 0.18,
        wobblesPerSec: 0.35,
        active: [
          [1.4, 4.3],
          [5.7, 8.6],
        ],
      },
    ],
  },
  // Engine purr
  "14": {
    durationSec: 15,
    layers: [engine({ db: -9, harmonics: 12, rolloffDb: 2.6, wobble: 0.01 })],
  },
  // Suspension creak
  "15": {
    durationSec: 9,
    layers: [
      { hz: 90, bandwidthHz: 160, db: -20 },
      {
        hz: 480,
        db: -5,
        harmonics: 9,
        rolloffDb: 3,
        wobble: 0.25,
        wobblesPerSec: 0.6,
        active: [
          [1, 1.8],
          [3.6, 4.6],
          [6.8, 7.5],
        ],
      },
    ],
  },
  // AC compressor rattle
  "16": {
    durationSec: 14,
    layers: [
      engine({ db: -10 }),
      {
        hz: 1800,
        bandwidthHz: 1100,
        db: -10,
        hitsPerSec: 5,
        decay: 5,
        active: [[4.5, 11]],
      },
      { hz: 1150, db: -12, active: [[4.5, 11]] },
    ],
  },
  // Smooth idle
  "17": {
    durationSec: 13,
    floorDb: -58,
    layers: [engine({ db: -10, harmonics: 14, wobble: 0.005 })],
  },
  // Wheel bearing hum
  "18": {
    durationSec: 20,
    layers: [
      { hz: 280, bandwidthHz: 260, db: -10, hitsPerSec: 1.1, decay: 1 },
      { hz: 320, db: -4, harmonics: 4, rolloffDb: 6, wobble: 0.04 },
    ],
  },
  // Fuel pump buzz
  "19": {
    durationSec: 10,
    layers: [
      { hz: 400, db: -8, harmonics: 16, rolloffDb: 2, active: [[0.8, 9.2]] },
    ],
  },
  // Timing chain rattle
  "20": {
    durationSec: 12,
    layers: [
      engine({ db: -8 }),
      { hz: 5200, bandwidthHz: 1700, db: -12, hitsPerSec: 7, decay: 3 },
      { hz: 1500, bandwidthHz: 500, db: -18, hitsPerSec: 3.5, decay: 5 },
    ],
  },
};

const hzToMel = (hz: number) => 2595 * Math.log10(1 + hz / 700);
const melToHz = (mel: number) => 700 * (10 ** (mel / 2595) - 1);
const dbToPower = (db: number) => 10 ** (db / 10);

const MEL_STEP = hzToMel(MAX_FREQUENCY_HZ) / BINS;

// Seeded, so the same recording always looks the same.
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function loudnessAt(layer: Layer, time: number) {
  const { active, hitsPerSec, decay = 5 } = layer;
  if (active && !active.some(([start, end]) => time >= start && time < end)) {
    return 0;
  }
  return hitsPerSec ? Math.exp(-((time * hitsPerSec) % 1) * decay) : 1;
}

function addLayer(power: number[][], layer: Layer) {
  const { hz, db, bandwidthHz, harmonics = 1, rolloffDb = 0 } = layer;
  const { wobble = 0, wobblesPerSec = 0.2 } = layer;

  for (let frame = 0; frame < power[0].length; frame++) {
    const time = frame / FRAMES_PER_SEC;
    const loudness = loudnessAt(layer, time);
    if (loudness === 0) continue;

    if (bandwidthHz) {
      for (let bin = 0; bin < BINS; bin++) {
        const distance = (melToHz((bin + 0.5) * MEL_STEP) - hz) / bandwidthHz;
        power[bin][frame] +=
          dbToPower(db) * loudness * Math.exp(-distance * distance);
      }
      continue;
    }

    const pitch =
      hz * (1 + wobble * Math.sin(2 * Math.PI * wobblesPerSec * time));
    for (let n = 1; n <= harmonics; n++) {
      const center = hzToMel(pitch * n) / MEL_STEP - 0.5;
      const level = dbToPower(db - (n - 1) * rolloffDb) * loudness;
      // Further than this from its center, a tone is too quiet to matter.
      const first = Math.max(0, Math.ceil(center - 3));
      const last = Math.min(BINS - 1, Math.floor(center + 3));
      for (let bin = first; bin <= last; bin++) {
        power[bin][frame] += level * Math.exp(-((bin - center) ** 2));
      }
    }
  }
}

function createSpectrogram(sound: Sound, seed: number): SpectrogramData {
  const { durationSec, floorDb = -48, layers } = sound;
  const random = createRandom(seed);
  const frames = durationSec * FRAMES_PER_SEC;

  const power = Array.from({ length: BINS }, (_, bin) => {
    const hz = melToHz((bin + 0.5) * MEL_STEP);
    const floor = dbToPower(floorDb - 22 * (hz / MAX_FREQUENCY_HZ));
    return new Array<number>(frames).fill(floor);
  });
  layers.forEach((layer) => addLayer(power, layer));

  const values = power.map((row) =>
    row.map((value) => {
      const db = 10 * Math.log10(value) + (random() - 0.5) * 9;
      return Math.round(Math.min(MAX_DB, Math.max(MIN_DB, db)) * 10) / 10;
    }),
  );

  return { values, minDb: MIN_DB, maxDb: MAX_DB, durationSec };
}

const cache = new Map<string, SpectrogramData>();

// TODO: replace with the spectrogram the API returns for the recording.
export function getMockSpectrogram(recordingId?: string): SpectrogramData {
  const id = recordingId && SOUNDS[recordingId] ? recordingId : DEFAULT_ID;
  let data = cache.get(id);
  if (!data) {
    data = createSpectrogram(SOUNDS[id], Number(id) * 7919);
    cache.set(id, data);
  }
  return data;
}
