### How Skia paints a spectrogram
**Date:** 2026-12-26
**What?** Trying `@shopify/react-native-skia` to replace the dummy spectrogram with one drawn from actual values.
**About?** Skia is a 2D drawing engine and has no spectrogram component. A spectrogram is a grid of loudness values (frequency by time), so drawing one means turning the grid into an image:

```
values[bin][frame] in dB -> 0..1 between minDb and maxDb -> colormap -> RGBA bytes -> Skia image -> stretched to fit
```

- `Skia.Image.MakeImage` takes the bytes (4 per pixel), the width and height, and the bytes per row. One value is one pixel, and linear filtering smooths it when it is scaled up.
- Images start at the top row, so the rows are flipped to put low frequencies at the bottom.
- One image is much cheaper than one element per value: 128 x 400 values would be 51,200 shapes.
- The mel scale spaces frequencies the way people hear them, which gives low engine sounds more room.
- On phones Skia is native code. On web it runs as an 8 MB WASM file (CanvasKit) that must load before Skia is imported.

**Harness:** Claude Code
**Session:** 7c0f3613-7a39-43d1-97b7-73ad2211e3e1
