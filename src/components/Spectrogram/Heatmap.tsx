import {
  AlphaType,
  Canvas,
  ColorType,
  FilterMode,
  Image,
  Skia,
} from "@shopify/react-native-skia";
import React, { useMemo } from "react";

import type { SpectrogramData } from "@/src/types/spectrogram";

import { toPixels } from "./toPixels";

export interface HeatmapProps {
  data: SpectrogramData;
  width: number;
  height: number;
}

export default function Heatmap({ data, width, height }: HeatmapProps) {
  const image = useMemo(() => {
    const bitmap = toPixels(data);
    return Skia.Image.MakeImage(
      {
        width: bitmap.width,
        height: bitmap.height,
        colorType: ColorType.RGBA_8888,
        alphaType: AlphaType.Opaque,
      },
      Skia.Data.fromBytes(bitmap.pixels),
      bitmap.width * 4,
    );
  }, [data]);

  return (
    <Canvas style={{ width, height }}>
      <Image
        image={image}
        x={0}
        y={0}
        width={width}
        height={height}
        fit="fill"
        sampling={{ filter: FilterMode.Linear }}
      />
    </Canvas>
  );
}
