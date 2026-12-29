# CSD — Car Sound Diagnosis (Mobile)

A React Native / Expo app that lets drivers record a sound their car is making and get a likely diagnosis, an explanation, other possible causes, and suggested next steps.

> **Status: UI prototype (v0.1).** All screens are built, and recording works on the device, and signup and login use the API, but diagnosis is not wired up yet. History and analysis results use hardcoded mock data.

## Tech stack

- [Expo](https://expo.dev) SDK 58, React Native 0.88, React 19.3 (React Compiler enabled)
- [expo-router](https://docs.expo.dev/router/introduction) for file-based navigation (typed routes)
- react-native-reanimated, react-native-svg, lucide-react-native icons
- `@shopify/react-native-skia` for the spectrogram (on web, `npm install` copies its WASM file to `public/`)
- Inter font via `@expo-google-fonts/inter`
- `expo-audio` for recording and playback (works in Expo Go)

## Getting started

```bash
npm install
npx expo start
```

The app calls the API at `http://localhost:8000`. Set `EXPO_PUBLIC_API_URL` to use another host, e.g. `http://10.0.2.2:8000` on an Android emulator or your computer's Wi-Fi address on a real phone.

From the Expo CLI you can open the app in Expo Go, an Android emulator, an iOS simulator, or a [development build](https://docs.expo.dev/develop/development-builds/introduction/).

| Script            | Description                    |
| ----------------- | ------------------------------ |
| `npm start`       | Start the Expo dev server      |
| `npm run android` | Start and open on Android      |
| `npm run ios`     | Start and open on iOS          |
| `npm run web`     | Start and open in the browser  |
| `npm run lint`    | Run ESLint (`expo lint`)       |

## Project structure

```
app/                  # Routes (expo-router). Thin wrappers that render screens from src/screens
  _layout.tsx         # Root stack; loads fonts once and hides the splash screen
  index.tsx           # Splash
  (tabs)/index.tsx    # Home (tab bar hidden)
  history.tsx         # Past recordings
  analysis.tsx        # Diagnosis report for a recording
  sign-in.tsx / sign-up.tsx
src/
  screens/            # Screen implementations (Splash, Home, History, Analysis, SignIn, SignUp)
  components/         # Reusable UI (Button, Input, AppText, HomeHeader, HomeBottomBar,
                      # RecordButton, CircularProgress, Spectrogram, Waveform, ...)
  theme/              # Design tokens: colors, fonts, typography, spacing, radius, shadow
assets/images/        # App icons, splash and home illustrations
```

Imports use the `@/` alias, which maps to the repo root (e.g. `@/src/theme`).

## App flow

```
Splash ──Get Started──▶ Home ──History──▶ History ──tap row──▶ Analysis
   │                     │
   └──Sign In──▶ Sign In ◀──Logout──┘
                   ▲ │
                   │ ▼
                 Sign Up
```

- **Home**: greeting header, illustration, and a floating dock with History / Record / Logout (Sign in for guests).
- **History**: filterable list of past recordings with status indicators.
- **Analysis**: spectrogram/waveform view, most likely cause with confidence, explanation, other possibilities, and recommended actions.

## Theming

Shared design tokens live in `src/theme` and are exported from `src/theme/index.ts`. The primary brand color is teal (`#0F98A8`). Use the theme tokens instead of hardcoded values in new components.

## Roadmap

- [x] Audio recording from the Record button
- [ ] Backend integration for sound analysis
- [x] Signup, login and session handling
- [ ] Load the diagnosis from the selected recording (only the title, date, and mock spectrogram change so far)
- [ ] Persist recording history
- [ ] Remove leftover Expo template files (`app/(tabs)/explore.tsx`, `app/modal.tsx`, `constants/theme.ts`, unused starter components)

## Change log

See [`AI_CHANGE_LOG.md`](AI_CHANGE_LOG.md) for a detailed history of the design and implementation changes.
