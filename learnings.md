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

### Local storage in a mobile app
**Date:** 2026-12-28
**What?** Where the app should keep login tokens, and what "local storage" means on a phone.
**About?** Each app has a private folder, and data saved there survives restarts, unlike React state. AsyncStorage is a plain key-value store, good for preferences and cached data. SecureStore is encrypted by the OS (iOS Keychain, Android Keystore) and suits small secrets such as tokens. Android deletes both on uninstall, but iOS usually keeps SecureStore data after a reinstall.
**Harness:** Claude Code
**Session:** session_011uzAHUTaMX9cH8q4S9cx35

### Sharing one token refresh
**Date:** 2026-12-28
**What?** What happens when several requests get a `401` together while refresh tokens rotate.
**About?** Rotation makes each refresh token work once. If two requests refresh with the same token, the second is rejected and the user is logged out. The first `401` should start the refresh and keep its promise, and the others wait for it:

```
Request 1 - 401 -+
                 +- one refresh - save new pair - retry both
Request 2 - 401 -+
```

If the server rotates the token but its reply is lost, the app is left with a blacklisted token. A short grace period on the backend fixes that. The app should end the session only on a `401` from the refresh, never on a network failure.
**Harness:** Claude Code
**Session:** session_011uzAHUTaMX9cH8q4S9cx35
