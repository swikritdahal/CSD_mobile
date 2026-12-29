import { LoadSkiaWeb } from "@shopify/react-native-skia/lib/module/web";
import React, { lazy, Suspense, useSyncExternalStore } from "react";

import type { HeatmapProps } from "./Heatmap";

// Skia reads CanvasKit when it is first imported, so the import has to wait for the WASM file.
const Heatmap = lazy(async () => {
  await LoadSkiaWeb({ locateFile: (file) => `/${file}` });
  return import("./Heatmap");
});

const subscribe = () => () => {};

export default function HeatmapLoader(props: HeatmapProps) {
  // The static export renders in Node, where the WASM file can't be fetched.
  const isBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!isBrowser) return null;

  return (
    <Suspense fallback={null}>
      <Heatmap {...props} />
    </Suspense>
  );
}
