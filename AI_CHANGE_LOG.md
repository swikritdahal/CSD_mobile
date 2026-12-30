# AI Change Log

A running log of changes made by the AI assistant during the session.

---

## Session: 2026-07-19

### Summary

Built the core screens, components, routing, and theming for the Car Sound Diagnosis mobile app. Wired splash → home, home → history, home → sign-in, and splash → sign-in/sign-up flows. Removed redundant per-screen font loading by moving font initialization into the root layout.

---

## Files Created

### Routes

| File              | Purpose                                   |
| ----------------- | ----------------------------------------- |
| `app/history.tsx` | Route entry point for the history screen. |
| `app/sign-in.tsx` | Route entry point for the sign-in screen. |
| `app/sign-up.tsx` | Route entry point for the sign-up screen. |

### Screens

| File                            | Purpose                                                    |
| ------------------------------- | ---------------------------------------------------------- |
| `src/screens/History/index.tsx` | Past recordings list with mock data.                       |
| `src/screens/SignIn/index.tsx`  | Sign-in form (email/phone + password).                     |
| `src/screens/SignUp/index.tsx`  | Sign-up form (full name, email, phone, password, confirm). |

### Components

| File                             | Purpose                                                |
| -------------------------------- | ------------------------------------------------------ |
| `src/components/Input/index.tsx` | Reusable labeled text input with optional error state. |

### Documentation

| File                 | Purpose                                                        |
| -------------------- | -------------------------------------------------------------- |
| `PROJECT_SUMMARY.md` | Initial project overview (created by mistake, now kept as-is). |

---

## Files Modified

### `app/_layout.tsx`

- Replaced hard-coded `useFonts` calls with the shared `fontSources` from `src/theme/fonts.ts`.
- Added `history`, `sign-in`, and `sign-up` screens to the `Stack`.
- Centralized splash screen hiding so fonts load before the first screen appears.

```tsx
import { fontSources } from "@/src/theme";

const [fontsLoaded, fontError] = useFonts(fontSources);

useEffect(() => {
  if (fontsLoaded || fontError) {
    SplashScreen.hideAsync();
  }
}, [fontsLoaded, fontError]);
```

### `src/theme/colors.ts`

- Added `backgroundGolden` (`#FFFBEB`) for the home screen background.
- Added `primaryLight` (`#48BCCA`) for welcome/guide text.
- Added `golden` and `goldenLight` accent colors.
- Added `overlay` and `backdrop` helpers.
- Added gradient definitions for the splash screen.

### `src/theme/fonts.ts`

- Defined `fontSources` and `fontFamilies` for Inter (regular, bold, italic).
- Exported them from `src/theme/index.ts` so the root layout can load them in one place.

### `src/screens/Splash/index.tsx`

- Added the `Get Started` CTA that navigates to `/(tabs)`.
- Added the `Sign In` link that navigates to `/sign-in`.
- Added overlay and typography styling to match the calm/trustworthy design direction.

### `src/screens/Home/index.tsx`

- Switched the background to `colors.backgroundGolden`.
- Added a centered car illustration and a lighter-teal instruction text.
- Integrated `HomeHeader` and `HomeBottomBar`.

```tsx
<Text style={styles.instruction}>
  Click on record so we can{"\n"}
  diagnose what could be{"\n"}
  wrong with your car.
</Text>
```

### `src/components/HomeHeader/index.tsx`

- Added a greeting and avatar placeholder for the logged-in home screen.

### `src/components/HomeBottomBar/index.tsx`

- Added a custom bottom dock with three actions:
  - **History** → `/history`
  - **Record** → `onRecord` prop (placeholder for recording logic)
  - **Logout** → `/sign-in`

```tsx
const handleHistory = () => {
  router.push("/history");
};

const handleLogout = () => {
  router.push("/sign-in");
};
```

### `src/components/RecordButton/index.tsx`

- Added the centered floating record button used in the home bottom bar.
- Later resized to 80×80 px so it fits cleanly inside the new floating pill dock.

### `src/components/Button/index.tsx`

- Added variants (`primary`, `secondary`, `outline`, `ghost`), loading state, icons, and full-width support.

### `src/components/AppText/index.tsx`

- Added a reusable text wrapper that consumes the theme fonts.

### `src/theme/index.ts` (barrel export)

- Confirmed all theme modules are exported from a single entry point.

---

## Subsequent Changes: History Screen Redesign & Floating Dock

### Files Created

| File | Purpose |
|------|---------|
| `src/components/Waveform/index.tsx` | Fake audio waveform visualization using colored bars. |

### Files Modified

#### `src/components/HomeBottomBar/index.tsx`

- Converted the full-width dock into a floating pill.
- Centered it, added full border radius, stronger shadow, and reduced internal padding.

```tsx
dock: {
  width: "100%",
  maxWidth: 360,
  backgroundColor: "#FFFFFF",
  borderRadius: 32,
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.12,
  shadowRadius: 24,
  elevation: 10,
}
```

#### `src/components/RecordButton/index.tsx`

- Reduced outer circle from 88×88 to 80×80 and inner circle from 72×72 to 64×64.
- Slightly increased shadow elevation to match the new dock.

#### `src/screens/Home/index.tsx`

- Reduced bottom wrapper padding so the new floating dock sits correctly.

#### `src/screens/History/index.tsx`

- Full redesign to match the provided reference:
  - New header: large “History” title + “Your past sound diagnoses” subtitle.
  - Search bar with filter icon button.
  - Visually selectable filter chips: `All`, `Healthy`, `Needs Attention`, `Critical`.
  - Recordings grouped by month using `SectionList`.
  - New card layout with colored status border, date block, status icon, title, likely diagnosis, confidence badge, waveform, duration, and chevron.
  - Added `status` and `confidence` fields to mock data.
- Added the floating `HomeBottomBar` at the bottom of the history screen.

```tsx
<SectionList
  sections={sections}
  keyExtractor={(item) => item.id}
  renderSectionHeader={renderSectionHeader}
  renderItem={renderItem}
  contentContainerStyle={styles.listContent}
  showsVerticalScrollIndicator={false}
/>
```

---

## Subsequent Changes: Analysis Page

### Files Created

| File | Purpose |
|------|---------|
| `app/analysis.tsx` | Route entry point for the analysis screen. |
| `src/screens/Analysis/index.tsx` | Detailed analysis screen for a single recording. |
| `src/components/Spectrogram/index.tsx` | Fake spectrogram visualization using `react-native-svg`. |

### Files Modified

#### `app/_layout.tsx`

- Registered the new `analysis` screen in the root stack.

#### `src/screens/History/index.tsx`

- Added `onPress` to history cards so tapping navigates to `/analysis`.

### Analysis Screen Structure

- Header with back button, title, and upload/share icon.
- Recorded card with play button, date/time, and duration badge.
- Toggle tabs: `Waveform` / `Spectrogram` (default: Spectrogram).
- Fake spectrogram visualization with Y-axis and X-axis labels.
- `Most Likely Cause` section with confidence progress bar.
- `Explanation` section.
- `Other Possibilities` list with chevrons.
- `What You Can Do` actionable section.
- Sticky footer with `Save Report` and `Share` buttons.

---

## Subsequent Fix: System UI Visibility

### Problem
The app was drawing edge-to-edge, covering the system status bar and navigation bar on Android.

### Fix
In `app.json`, disabled edge-to-edge mode:

```json
"android": {
  "edgeToEdgeEnabled": false
}
```

### Verification
Confirmed all screens already use `SafeAreaView` from `react-native-safe-area-context`, so content avoids notches and system insets without breaking layout.

---

## Subsequent Change: Background Color

### What changed
- Removed the golden yellow background.
- Replaced the page background color with a light teal/aqua shade.

### Files modified

#### `src/theme/colors.ts`
- Changed `background` from `#F7F8FA` to `#E8F7F8`.
- Added `backgroundTeal: "#E8F7F8"` as an alias for clarity.
- Removed `backgroundGolden` since it is no longer used.

#### `src/screens/Home/index.tsx`
- Changed `SafeAreaView` background from `colors.backgroundGolden` to `colors.background`.

#### `src/screens/History/index.tsx`
- Changed `SafeAreaView` background from `colors.backgroundGolden` to `colors.background`.

#### `src/screens/Analysis/index.tsx`
- Already used `colors.background`, so it automatically adopted the new light teal/aqua.

### Notes
- Splash, Sign In, and Sign Up screens keep their background images, so they are unaffected.
- The analysis page reference you shared uses a similar light cool background, so the app now has a consistent page background across Home, History, and Analysis.

---

## Subsequent Revert: Back to Golden Yellow Background

### What changed
- Reverted the page background back to the original golden yellow.

### Files modified

#### `src/theme/colors.ts`
- Restored `background` to `#F7F8FA`.
- Restored `backgroundGolden: "#FFFBEB"`.
- Kept `backgroundTeal: "#E8F7F8"` as a leftover alias for potential future use.

#### `src/screens/Home/index.tsx`
- Changed `SafeAreaView` background back to `colors.backgroundGolden`.

#### `src/screens/History/index.tsx`
- Changed `SafeAreaView` background back to `colors.backgroundGolden`.

#### `src/screens/Analysis/index.tsx`
- Changed `SafeAreaView` and footer background from `colors.background` to `colors.backgroundGolden` so all pages share the same background.

---

## Subsequent UI Polish: History & Analysis

### Feedback addressed
1. Consistent page content height/padding across Home, History, Splash, and Analysis.
2. History title should use Inter in aqua shade; no italics; add a back button.
3. Remove waveform and timestamp from History cards.
4. Filter chips should not truncate; wrap to multiple lines.
5. Remove confidence badges from History cards; move navigation chevron to the top-right.

### Files modified

#### `src/screens/History/index.tsx`
- Header: changed to horizontal layout with plain `ChevronLeft` back button on the left and stacked title/subtitle on the right.
- Header: changed title font to match the Home greeting format (`fontFamily: regular`, size 32, lineHeight 40, `colors.primaryLight`), without italics.
- Header: matched Home/Splash header padding (`paddingTop: spacing.xl`, `paddingBottom: spacing.lg`).
- Container: changed `paddingHorizontal` from `spacing.lg` to `spacing.xl` to match Home.
- Removed `Waveform` import and usage.
- Removed `time`, `duration`, and `confidence` from card UI and mock data.
- Removed confidence badge from cards.
- Moved `ChevronRight` to the top-right corner of the card.
- Changed `chipRow` to `flexWrap: "wrap"` so all chips are visible.

#### `src/screens/Analysis/index.tsx`
- Header: replicated the History header layout with a plain `ChevronLeft` back button and stacked title/subtitle.
- Header: changed title color to `colors.primaryLight` and matched Home greeting font format (`fontFamily: regular`, size 32, lineHeight 40).
- Header: matched Home/Splash padding (`paddingTop: spacing.xl`, `paddingBottom: spacing.lg`, `paddingHorizontal: spacing.xl`).
- Removed the top-right upload icon from the header to match the History header style.
- Added subtitle "Detailed diagnosis report".
- Scroll content: changed `paddingHorizontal` from `spacing.lg` to `spacing.xl`.
- Footer: changed `paddingVertical` from `spacing.md` to `spacing.sm` and `paddingHorizontal` to `spacing.xl`.

#### `src/components/HomeBottomBar/index.tsx`
- Reduced wrapper `paddingBottom` from `spacing.md` to `spacing.sm` to align the dock with the Analysis footer height.

---

## Subsequent Layout Fix: Responsive Spectrogram + Consistent Screen Heights + Smaller Dock

### Problems addressed
1. Spectrogram on Analysis was overflowing its container on narrow screens.
2. Content area height differed across Home, History, and Analysis because header and footer heights were not standardized.
3. Dock was too large; user wanted a smaller, cuter dock.

### Files modified

#### `src/components/Spectrogram/index.tsx`
- No change to the component itself; it still accepts `width` and `height` props.

#### `src/screens/Analysis/index.tsx`
- Added `useWindowDimensions` to compute spectrogram size from screen width.
- Spectrogram width = `screenWidth - spacing.xl * 2 - spacing.md * 2`.
- Spectrogram height = `spectrogramWidth * 0.5` (scales with width).
- Passed computed dimensions into `<Spectrogram width={...} height={...} />`.
- Set header `minHeight: 164` to match Home header.
- Reduced footer height to 64 px (padding 4 top + 4 bottom around the 56 px buttons) to match the new dock.

#### `src/components/HomeHeader/index.tsx`
- Set `minHeight: 164` on the header container to create a fixed header height.

#### `src/screens/History/index.tsx`
- Set header `minHeight: 164` to match Home header.

#### `src/components/HomeBottomBar/index.tsx`
- Reduced dock `maxWidth` from `360` to `300`.
- Reduced dock `borderRadius` from `32` to `28`.
- Reduced content padding from `spacing.md` to `spacing.sm`.
- Reduced side icon size from `24` to `20`.
- Reduced label font size from `12` to `11`.
- Reduced side button `minWidth` from `64` to `52`.
- Reduced `RecordButton` size from 80×80 to 68×68 (inner from 64×64 to 56×56) and mic icon from `32` to `24`.
- Set wrapper `height: 64` to standardize the bottom bar footprint.

#### `src/screens/Home/index.tsx`
- Removed extra bottom wrapper padding so the Home bottom bar footprint is exactly the dock’s `64 px` height.

### Result
- All three screens now have the same header height (164 px) and bottom bar height (64 px).
- The content area between header and footer is the same height on every screen.
- Spectrogram no longer overflows.
- Dock is smaller and visually lighter.

---

## Subsequent Fix: System UI Visibility in Expo Go

### Problem
Even with `edgeToEdgeEnabled: false` in `app.json`, the app still covered the status bar and navigation bar inside **Expo Go**. This is because Expo Go's own native shell runs edge-to-edge and the `app.json` flag has limited effect inside it.

### Fix

#### New dependency
- Installed `expo-navigation-bar` (`~5.0.10`) for controlling the Android navigation bar at runtime.

#### `app/_layout.tsx`
- Added `SystemUI.setBackgroundColorAsync("#FFFBEB")` on mount — this sets the root view background color, which shows behind the system bars when the app is edge-to-edge.
- Added `NavigationBar.setHidden(false)` on Android to ensure the bottom nav bar is not hidden.
- Changed `StatusBar` style from `"auto"` to `"dark"` (dark icons for the light golden background).

```tsx
useEffect(() => {
  SystemUI.setBackgroundColorAsync("#FFFBEB");

  if (Platform.OS === 'android') {
    NavigationBar.setHidden(false);
  }
}, []);
```

#### `app.json`
- Added explicit `android.statusBar` config (dark-content, golden background, non-translucent).
- Added explicit `android.navigationBar` config (dark-content, golden background).

```json
"statusBar": {
  "barStyle": "dark-content",
  "backgroundColor": "#FFFBEB",
  "translucent": false
},
"navigationBar": {
  "barStyle": "dark-content",
  "backgroundColor": "#FFFBEB"
}
```

---

## Decisions Made

1. **Fonts load once at the root.** `expo-splash-screen` keeps the native splash visible until `useFonts` resolves, so every screen can assume fonts are ready.
2. **Home and History use golden yellow background.** `backgroundGolden` (`#FFFBEB`) is back as the page background for these screens.
3. **No auth state yet.** The app currently treats the user as already logged in on the home screen. Logout just navigates to `/sign-in`.
4. **Icons come from `lucide-react-native` and `@expo/vector-icons`.** Lucide handles UI icons; MaterialIcons handles the splash CTA car icon.
5. **Route wrappers are thin.** Each route file (`app/history.tsx`, etc.) only imports and renders the screen component.

---

## Known Issues Left

1. **`Button` component has TypeScript errors.** The `style` array can receive `false` from short-circuit conditions like `fullWidth && styles.fullWidth`, and it uses dynamic indexing `styles[variant]` which is not type-safe. Intentionally deferred so you can focus on learning the core UI first.

2. **No real recording logic.** The `RecordButton` and `HomeBottomBar` only accept an `onRecord` prop; no `expo-av` or `expo-audio` integration is in place yet.

3. **History data is mocked.** `MOCK_RECORDINGS` in `src/screens/History/index.tsx` is hard-coded.

---

## Session: 2026-07-30

### Summary

Major rework of History, Analysis, SignIn, and SignUp screens. Introduced compact table-style rows, animated filters, typing animations, skeleton loaders, and clean minimal auth screens.

---

## History Screen Rework

### `src/screens/History/index.tsx`

#### Data & Filtering
- Expanded mock data from 5 to 20 recordings spanning May–July 2026.
- All three filters (category, date range, search) now **actually filter** the list.
- Category filters: All / Healthy / Needs Attention / Critical.
- Date filter: single dropdown with options (All time, This week, This month, Last 3 months, Last 6 months).
- Added search field (later removed per user feedback).
- Combined filters chain together: category + date range.

#### Layout
- Replaced card-based layout with **compact table-style rows** (Samsung Settings reference):
  - Colored circular icon (status-based) on the left.
  - Bold title + subtitle (`"Status · Date"`).
  - ChevronRight indicator.
  - Colored left border (3px) + tinted background based on status.
  - Rows grouped by month with section headers (JULY 2026, etc.).
- Reduced horizontal padding from `spacing.xl` (32px) to `spacing.lg` (24px) across all screens.

#### Filter Animation
- Filter chips now show **only the colored dot** when unselected.
- When selected, chip expands to show dot + text with **LayoutAnimation** for smooth width transition.
- `LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)` on chip press.
- Android: `UIManager.setLayoutAnimationEnabledExperimental(true)` enabled.

#### Typing Animation
- Added `useTypingAnimation` hook — reveals text character-by-character using `setTimeout` loop.
- Applied to **chip badge text** (30ms per character) — label types out when chip is selected.
- Applied to **help text** (20ms per character) — text regenerates on filter change.
- Help text is **italic** (`fontFamilies.italic`) and contextual (e.g. "Showing healthy recordings · this month").

#### Help Text
- Added italic help text between filters and list showing current filter state.
- Updates dynamically when category or date filter changes.

#### Skeleton Loaders
- Added `SkeletonBar`, `SkeletonRow`, `SkeletonSection` components.
- Animated pulse effect using `Animated.loop` with opacity 0.3↔0.7.
- Shows 2 skeleton sections with 3 rows each when filters change (500ms loading state).

#### Navigation
- Card tap passes `{ id, title, status, date }` to `/analysis` via route params.

#### Empty State
- When filters return no results: `ClipboardList` icon + "No recordings found" + "Clear filters" button.

---

## Analysis Screen Rework

### `src/screens/Analysis/index.tsx`

#### Card Structure
- Cards restructured with **distinct header/body sections**:
  - Card header: light grey background (`colors.surfaceSecondary`), bottom border, icon + title.
  - Card body: white background, padded content.
- Card 1 header changed from "Recorded" to **"Spectrogram"**.
- Card 1 body: recording title as bold primary text, date/time as subtitle. Removed degree element (`32°C ambient`).
- **3 persistent cards** — only header + body content swaps on tab switch, card containers stay.

#### Tabs
- Redesigned tab bar: standalone rounded pills with border (unselected) vs filled (selected).
- `borderWidth: 1.5`, `borderRadius: radius.full`.
- Selected: `backgroundColor: colors.primary`, `borderColor: colors.primary`.
- Unselected: transparent background, `borderColor: colors.border`.

#### Skeleton Loaders
- Added `SkeletonBar` and `SkeletonContent` components.
- 600ms loading animation on tab switch with pulsing skeleton bars.

#### Removed
- "ML verified" tag from Most Likely Cause card. Only "High confidence" remains.

#### Padding
- Reduced horizontal padding from `spacing.xl` to `spacing.lg`.

---

## SignIn & SignUp Screen Rework

### `src/screens/SignIn/index.tsx` & `src/screens/SignUp/index.tsx`

#### Design
- Removed `ImageBackground` and overlay.
- Clean, minimal UI with `colors.surfaceSecondary` (off-white) background.
- **CSD logo** at top center: `fontFamilies.bold`, `fontSize: 42`, `colors.primary`, `letterSpacing: 4`.

#### Sign Up Fields
- Name, ID (placeholder: "Email or mobile number (US)"), Password, Confirm Password.
- Custom inline `TextInput` (not using Input component).
- Labels turn **teal + bold** when field is focused.
- Inputs get **teal border + light teal background** on focus.
- Back button: white circle with grey ChevronLeft icon.

#### Sign In Fields
- ID, Password.
- Same teal focus styling as Sign Up.
- **"Forgot password?"** link aligned right below password field.
- Back button with same styling.

#### Both Screens
- Footer links to alternate screen (Sign In ↔ Sign Up).
- Consistent `spacing.xl` horizontal padding, `spacing.lg` gap between sections.

---

## Global Changes

### Padding
- All screens (Home, History, Analysis) reduced from `spacing.xl` (32px) to `spacing.lg` (24px) horizontal padding.

### Files Modified
| File | Changes |
|------|---------|
| `src/screens/History/index.tsx` | Full rework: 20 recordings, compact rows, animated filters, typing animation, skeletons, help text |
| `src/screens/Analysis/index.tsx` | Card headers, tab redesign, Spectrogram card title, skeletons, removed ML verified |
| `src/screens/SignIn/index.tsx` | Full rework: clean UI, CSD logo, teal focus, forgot password |
| `src/screens/SignUp/index.tsx` | Full rework: clean UI, CSD logo, teal focus, 4 fields |
| `src/screens/Home/index.tsx` | Reduced horizontal padding |

---

## Decisions Made

1. **Fonts load once at the root.** `expo-splash-screen` keeps the native splash visible until `useFonts` resolves.
2. **No auth state yet.** The app currently treats the user as already logged in on the home screen.
3. **Icons come from `lucide-react-native` and `@expo/vector-icons`.**
4. **Route wrappers are thin.** Each route file only imports and renders the screen component.
5. **No new dependencies added.** All animations use React Native primitives (`Animated`, `LayoutAnimation`).
6. **Typing animation** implemented via `useTypingAnimation` hook with `setTimeout` loop.

---

## Known Issues Left

1. **`Button` component has TypeScript errors.** Deferred.

2. **No real recording logic.** `RecordButton` and `HomeBottomBar` only accept an `onRecord` prop.

3. **History data is mocked.** `MOCK_RECORDINGS` in `src/screens/History/index.tsx` is hard-coded.

---

## Session: 2026-12-24

### Summary

Made the record button work. Pressing it records from the microphone, brings the Home illustration to life with the live sound level, and stopping opens a pop-up to play the clip, request an analysis, record again, or discard it. Requesting an analysis shows a loading screen before the Analysis screen. Nothing is uploaded yet, so the wait and the result are mocked. Added a backend API spec (`docs/api-spec.md`) for the auth and user endpoints, which the agent wiring up the API works from.

---

## Feature: Interactive recording

### Files Created

| File | Purpose |
| ---- | ------- |
| `src/hooks/useCarRecorder.ts` | Permission, start, stop, discard, elapsed time, and live sound levels, on top of `expo-audio`. |
| `src/components/RecordingScene/index.tsx` | The recording animation. |
| `src/components/RecordingScene/carPath.ts` | Car and headlight SVG paths traced from the Home illustration. |
| `src/components/ClipPlayer/index.tsx` | Plays the recorded clip, with a waveform built from its real levels. |
| `src/utils/soundLevel.ts`, `soundLevel.web.ts`, `soundLevel.shared.ts` | Read the mic level as 0 to 1. Web has its own version because `expo-audio` has no metering there. |
| `src/utils/formatDuration.ts` | Formats milliseconds as `m:ss`. |
| `docs/screenshots/recording.png` | Screenshots for the pull request. |

### Files Modified

#### `src/screens/Home/index.tsx`

- The illustration crossfades into the live scene while recording: the headlights flicker on, the car shakes with loudness, and rings and bars carry each sound outward.
- The instruction text gives way to a timer, then the clip player, or a message when the microphone is refused or recording fails.
- The shake and the headlight flicker are off when the device asks for reduced motion.

#### `src/components/RecordButton/index.tsx`

- Added `isRecording`, which turns the button into a red stop button, and accessibility labels.

#### `src/components/HomeBottomBar/index.tsx`

- Added `isRecording` and `onDiscard`. Discard replaces History while there is a recording, and Logout is hidden while recording.

#### `src/screens/History/index.tsx`

- The record button now returns to Home and starts recording. It did nothing before.

#### `app.json`

- Added the `expo-audio` plugin with the microphone permission text.

#### `package.json`

- Added `expo-audio` (`~1.1.1`), and `expo-asset` (`~12.0.13`) because npm otherwise resolves that peer dependency to the SDK 58 version.

#### `README.md`

- Updated the status, tech stack, and roadmap for recording.

---

## Change: Recording pop-up with an analysis button

Reworks the review step of "Interactive recording" above, from user feedback: the finished clip no longer sits on the Home screen.

### Files Created

| File | Purpose |
| ---- | ------- |
| `src/components/RecordingPopup/index.tsx` | Pop-up over Home with the help text, clip player, "Request analysis", "Record again", and "Discard". |
| `docs/screenshots/recording-flow.gif` | Screen recording of the whole flow for the pull request. |

### Files Modified

#### `src/screens/Home/index.tsx`

- Shows `RecordingPopup` after a recording instead of the inline player.
- "Request analysis" opens the Analysis screen, which still shows mock data. `handleRequestAnalysis` is where the upload goes once the API is connected.

#### `src/components/ClipPlayer/index.tsx`

- Background from `surface` to `surfaceSecondary` and `padding` from `spacing.md` to `spacing.sm`, to sit inside the white pop-up.

### Files Deleted

- `docs/screenshots/recording.png`: replaced by the screen recording.

---

## Change: Smaller analysis button in the player row

From PR feedback on "Recording pop-up with an analysis button" above: the full-width button was too heavy.

### Files Modified

#### `src/components/RecordingPopup/index.tsx`

- Replaced the full-width "Request analysis" button with a small "Analyze" button after the timestamp. Screen readers still announce "Request analysis".

#### `src/components/ClipPlayer/index.tsx`

- Added an `action` slot after the timestamp.
- To make room: `BAR_COUNT` from 36 to 24, play button from 44 to 40, `gap` from `spacing.md` to 12.
- Play button from teal to white with a teal icon, so "Analyze" is the only filled button. The row is now fully rounded.

---

## Change: Analyze button as an icon

From PR feedback on "Smaller analysis button in the player row" above.

### Files Modified

#### `src/components/RecordingPopup/index.tsx`

- The "Analyze" label is now a `Sparkles` icon in a 40px circle, the same icon the Analysis screen uses for its explanation. Screen readers still announce "Request analysis".

#### `src/components/ClipPlayer/index.tsx`

- `BAR_COUNT` from 24 to 30, to fill the space the label left.

---

## Feature: Loading screen while a recording is analyzed

### Files Created

| File | Purpose |
| ---- | ------- |
| `src/services/analysis.ts` | `analyzeRecording(recording, signal)`, the one function to replace when the API is ready. For now it resolves after 7 seconds. |
| `src/hooks/useAnalysis.ts` | Runs the analysis and tracks `idle`, `analyzing`, and `failed`. Cancelling aborts the request. |
| `src/screens/Analyzing/index.tsx` | The loading screen, including the slow (after 15 seconds) and failed states. |
| `src/screens/Analyzing/GaugeSpinner.tsx` | Loader: a gauge that sweeps around the car. |
| `src/screens/Analyzing/SpinnerVerb.tsx` | Car-themed verbs that change every 2.2 seconds. |
| `src/components/Car/index.tsx` | The car drawing, moved out of `RecordingScene` so both screens share it. `carPath.ts` moved with it. |
| `docs/screenshots/analyzing-states.png` | Loading, slow, and failed states for the pull request. |

### Files Modified

#### `src/screens/Home/index.tsx`

- Shows `Analyzing` in place of Home while an analysis runs, then opens the Analysis screen with the result's `id`.
- Cancelling, or going back after a failure, returns to the pop-up with the recording intact.

#### `src/components/RecordingPopup/index.tsx`

- Analyze icon from `Sparkles` to `Stethoscope`: it stands for both listening and diagnosing.

#### `src/components/RecordingScene/index.tsx`

- Uses the shared `Car` component. No visual change.

#### `docs/screenshots/recording-flow.gif`

- Re-recorded with the new icon and loading screen.

---

## Change: Smooth hand-over from the loading screen to the report

From user feedback: the end of loading and the appearance of the Analysis screen were abrupt.

### Files Created

| File | Purpose |
| ---- | ------- |
| `src/components/Reveal/index.tsx` | Fades its children up into place after a delay, when active. |

### Files Modified

#### `src/screens/Analyzing/` (`index.tsx`, `GaugeSpinner.tsx`, `SpinnerVerb.tsx`)

- New `done` state, about 1 second long: the dial fills from wherever the sweep is, the headlights flash, and the verb becomes "Done".

#### `src/hooks/useAnalysis.ts`

- Added the `done` status and `result`, and renamed `cancel` to `reset`. The screen now decides when to move on, instead of an `onComplete` callback.

#### `src/screens/Home/index.tsx`

- Opens the report with `reveal: "1"`, and keeps the finished loader up for 600 ms so Home doesn't flash between the two screens.

#### `src/screens/Analysis/index.tsx`

- With `reveal`, the sections appear in reading order over about 2 seconds. The timings are in `REVEAL`. Reports opened from History appear at once, and switching tabs ends the reveal.

#### `src/components/Spectrogram/index.tsx`

- Added `animated` and `delay`: draws left to right behind a playhead.

#### `src/components/CircularProgress/index.tsx`

- Added `animated` and `delay`: counts up from 0. The ring is now an SVG arc instead of two rotated half circles, so it can animate and starts at 12 o'clock.

#### `app/_layout.tsx`

- The Analysis screen fades in when it is opened with `reveal`, and keeps the default transition otherwise.

---

## Change: Analysis verbs on the loading screen

From user feedback: the car-themed verbs were too silly for an analysis.

### Files Modified

#### `src/screens/Analyzing/SpinnerVerb.tsx`

- Verbs are now Analyzing, Decoding, Evaluating, Assessing, Examining, and Probing, always starting with Analyzing instead of a random one.

#### `src/screens/Analyzing/index.tsx`

- Subtitle from "Analyzing the sound of your car" to "Going through the sound of your car", so it doesn't repeat the first verb.

---

## Chore: Upgrade Expo from SDK 54 to SDK 58

Expo 58.1.5, React Native 0.88.2, React 19.3, Reanimated 4.7, TypeScript 6. The other Expo and React Native packages use the versions SDK 58 bundles.

### Files Modified

#### `package.json`

- Removed `react-native-audio-recorder-player`: unused, and it brought its own native code into the build.
- Removed `@react-navigation/*`: `expo-router` has its own copy since SDK 56 and doesn't work alongside the originals.

#### `app.json`

- Removed `newArchEnabled` and `edgeToEdgeEnabled`, which no longer exist. The new architecture is always on, and Android always draws edge to edge.

#### `app/_layout.tsx`

- The theme imports now come from `expo-router`.

#### `src/screens/History`, `Analysis`, `SignIn`, `SignUp` (`index.tsx`)

- `SafeAreaView` now comes from `react-native-safe-area-context`. The deprecated React Native one adds no padding on Android, where content would now sit under the system bars.

#### `src/screens/History/index.tsx`

- Removed a `setDisplayed("")` that the new React lint rules reject. The first typing step already clears the text.

#### `src/screens/Splash`, `Analyzing/GaugeSpinner.tsx`, `Analyzing/SpinnerVerb.tsx`

- `StyleSheet.absoluteFillObject` was removed from React Native; `absoluteFill` replaces it.

#### `src/components/RecordingPopup/index.tsx`

- Added `navigationBarTranslucent`, so the backdrop also covers the Android navigation bar.

#### `src/components/ui/icon-symbol.tsx`

- Narrowed a type, because symbol names can now be objects.

### Files Deleted

- `src/components/haptic-tab.tsx`: unused Expo template file that imported `@react-navigation`.

---

## Chore: Backend API spec for auth and users

Written in the backend repo from its code, so the agent integrating the API has one contract to follow.

### Files Created

| File | Purpose |
| ---- | ------- |
| `docs/api-spec.md` | Spec for signup, login, token refresh, the user list and user detail: requests, responses, errors, token rotation, and `fetch()` only. Each endpoint ends with a `- [ ] Done` box, which the agent must tick once that endpoint is integrated. |

---

## Decisions Made

1. **Fonts load once at the root.** `expo-splash-screen` keeps the native splash visible until `useFonts` resolves.
2. **No auth state yet.** The app currently treats the user as already logged in on the home screen.
3. **Icons come from `lucide-react-native` and `@expo/vector-icons`.**
4. **Route wrappers are thin.** Each route file only imports and renders the screen component.
5. **`expo-audio` instead of `react-native-audio-recorder-player`.** It is included in Expo Go, so recording can be tested without a development build.
6. **The recording animation uses Reanimated.** It updates continuously, so it runs on the UI thread. Existing screens keep React Native's `Animated`.
7. **Typing animation** implemented via `useTypingAnimation` hook with `setTimeout` loop.
8. **The loading screen is part of Home, not a route.** The recording stays in Home's state, so it survives a cancel or a failure without being passed between screens.
9. **API calls use the built-in `fetch()` only.** No HTTP library such as axios.

---

## Known Issues Left

1. **Recordings are not saved or sent.** A clip is lost once its pop-up closes, including after requesting an analysis.
2. **Not tested on a phone.** Recording was tested in Chromium with a simulated microphone. The iOS and Android bundles build on SDK 58, but no native app has been compiled with it, and the level range (-50 to -5 dB) may need tuning on real devices.
3. **Two lock files.** `package-lock.json` and `yarn.lock` are both committed. `expo-doctor` warns that EAS Build may pick the wrong package manager.
4. **The analysis is mocked.** `src/services/analysis.ts` never fails on its own, and the Analysis screen ignores the `id` it receives.
5. **History data is mocked.** `MOCK_RECORDINGS` in `src/screens/History/index.tsx` is hard-coded.

---

## Session: 2026-12-26

### Summary

Replaced the dummy spectrogram bars on the Analysis screen with a real heatmap, painted by `@shopify/react-native-skia` from a grid of decibel values. The values are still mocked, in the shape the API could return, with a different sound for each dummy recording.

---

## Feature: Spectrogram painted from values with Skia

Skia has no spectrogram component. Each dB value becomes one coloured pixel of an image, which Skia stretches to the size of the card.

### Files Created

| File | Purpose |
| ---- | ------- |
| `src/types/spectrogram.ts` | `SpectrogramData`: `values[frequencyBin][timeFrame]` in dB, the dB range, and the duration. |
| `src/services/mockSpectrogram.ts` | Mock data: 128 mel bins (0 to 8 kHz) by 400 frames of an engine idling, with firing harmonics, valve ticks, and noise. |
| `src/components/Spectrogram/toPixels.ts` | Turns dB values into RGBA pixels with the magma colormap. |
| `src/components/Spectrogram/Heatmap.tsx` | Draws the pixels in a Skia `Canvas`. |
| `src/components/Spectrogram/HeatmapLoader.tsx`, `HeatmapLoader.web.tsx` | Native renders the heatmap directly. Web first loads CanvasKit, Skia's WASM build. |

### Files Modified

#### `src/components/Spectrogram/index.tsx`

- Takes `data` and renders the heatmap instead of random SVG bars. Removed `barCount`. The reveal sweep is unchanged.
- Background from `#0F172A` to `#000004`, the quietest colour of the colormap.

#### `src/screens/Analysis/index.tsx`

- Passes the mock data, and the end of the time axis comes from its `durationSec`.

#### `package.json`

- Added `@shopify/react-native-skia` 2.14.0, the version SDK 58 bundles.
- Added a `postinstall` script that copies `canvaskit.wasm` (8 MB) to `public/` for web. The copy is in `.gitignore`.

---

## Change: A different spectrogram for each dummy recording

From user feedback: every report showed the same values, so there was no variation to look at.

### Files Modified

#### `src/services/mockSpectrogram.ts`

- `MOCK_SPECTROGRAM` is now `getMockSpectrogram(recordingId)`. Each of the 20 History recordings has its own sound and duration, described as layers of tones, noise, and repeated hits. Unknown ids get the engine idle.
- Values are generated when a recording is first opened, then cached.

#### `src/screens/Analysis/index.tsx`

- The spectrogram, title, date, and duration now match the recording that was opened. Removed the hard-coded time of day, which History doesn't have.

---

## Decisions Made

1. **Fonts load once at the root.** `expo-splash-screen` keeps the native splash visible until `useFonts` resolves.
2. **No auth state yet.** The app currently treats the user as already logged in on the home screen.
3. **Icons come from `lucide-react-native` and `@expo/vector-icons`.**
4. **Route wrappers are thin.** Each route file only imports and renders the screen component.
5. **`expo-audio` instead of `react-native-audio-recorder-player`.** It is included in Expo Go, so recording can be tested without a development build.
6. **The recording animation uses Reanimated.** It updates continuously, so it runs on the UI thread. Existing screens keep React Native's `Animated`.
7. **Typing animation** implemented via `useTypingAnimation` hook with `setTimeout` loop.
8. **The loading screen is part of Home, not a route.** The recording stays in Home's state, so it survives a cancel or a failure without being passed between screens.
9. **API calls use the built-in `fetch()` only.** No HTTP library such as axios.
10. **The spectrogram takes dB values, not an image or raw audio.** The layout matches librosa's `power_to_db(melspectrogram(...))`, so a backend can send it as plain JSON, and the app controls the colours.

---

## Known Issues Left

1. **Recordings are not saved or sent.** A clip is lost once its pop-up closes, including after requesting an analysis.
2. **Not tested on a phone.** Recording and the Skia spectrogram were tested in Chromium only. The iOS and Android bundles build, but no native app has been compiled with SDK 58, and the level range (-50 to -5 dB) may need tuning on real devices.
3. **The analysis is mocked.** `src/services/analysis.ts` never fails on its own, and the diagnosis text on the Analysis screen is the same for every recording.
4. **The spectrogram is mocked.** `getMockSpectrogram` makes up the values, a newly recorded clip always shows the engine idle, and `docs/api-spec.md` has no endpoint that returns one yet.
5. **History data is mocked.** `MOCK_RECORDINGS` in `src/screens/History/index.tsx` is hard-coded.

---

## Session: 2026-12-28

### Summary

Connected signup, login and token refresh to the API. Tokens are kept in the phone's encrypted storage, and the app still works without an account.

---

## Feature: Signup, login and token refresh

### Files Created

| File | Purpose |
| ---- | ------- |
| `src/services/api.ts` | `fetch()` client: base URL, 15 s timeout, `ApiError` and `NetworkError`, and one shared token refresh. |
| `src/services/auth.ts` | `signUp`, `signIn` and `signOut`. |
| `src/services/session.ts` | Holds the tokens and the session status (`loading`, `guest`, `signedIn`). |
| `src/services/tokenStorage.ts` | Saves the tokens with `expo-secure-store`. |
| `src/services/tokenStorage.web.ts` | `localStorage` version, because SecureStore has no web support. |
| `src/hooks/useSession.ts` | Reads the session in components. |
| `src/components/SessionNotice/index.tsx` | "Your session ended" notice with a sign-in link. |
| `docs/screenshots/signup-login-flow.gif` | Recording of the flow. |

### Files Modified

#### `src/screens/SignUp/index.tsx`

- Email and phone are both required, because the API requires both. Removed the "at least an email or a phone number" hint.
- Phone numbers are sent as `+1XXXXXXXXXX`. The API doesn't strip brackets or dots.
- API errors show under their field and clear when the field is edited.

#### `src/screens/SignIn/index.tsx`

- "ID" is now "Email", because the API doesn't accept a phone number here.
- Shows API and connection errors above the button.

#### `src/components/HomeBottomBar/index.tsx`

- Logout clears the session. Guests see "Sign in" instead.

#### `src/components/HomeHeader/index.tsx`

- "Hi Abhaya," is now "Hi there,". Login doesn't return a name.

#### `app/_layout.tsx`, `app/index.tsx`

- The session is restored at launch, and signed-in users skip the splash screen.

#### `app.json`, `package.json`

- Added `expo-secure-store` (~58.0.4). Its Face ID permission is off, because the app doesn't use it.

#### `docs/api-spec.md`

- Ticked signup, login and refresh. A rejected refresh token now leads to guest mode, not the login screen. Added a list of pending backend changes at the bottom.

---

## Decisions Made

1. **The app works without an account.** Nothing sends a guest ID yet.
2. **Requests that expire together share one refresh.** Each refresh token works once, so a second refresh would fail and end the session.
3. **Only a `401` from the refresh ends the session.** After a network or server error the tokens are kept, which also suits a grace period on the backend.
4. **Tokens go in SecureStore, not AsyncStorage.** AsyncStorage isn't encrypted, and the refresh token works for 30 days.
5. **API calls use the built-in `fetch()` only.** No HTTP library such as axios.
6. **Fonts load once at the root**, and route files only render their screen component.
7. **The loading screen is part of Home, not a route.** The recording stays in Home's state, so it survives a cancel or a failure.

---

## Known Issues Left

1. **Backend changes are pending.** See the list at the bottom of `docs/api-spec.md`. "Forgot password?" does nothing until its endpoint exists.
2. **Not tested on a phone or against the real backend.** The flow was tested in Chromium against a stand-in API that follows the spec. The Android bundle builds, but SecureStore itself has not run on a device.
3. **No screen uses `request()` yet.** It adds the token and refreshes it, and the analysis endpoints will be the first to need it.
4. **iOS may keep the tokens after an uninstall**, so a reinstalled app can start signed in.
5. **Recordings are not saved or sent**, and the analysis and History data are mocked.

---

## Session: 2026-12-29

### Summary

Added the sound upload and analysis endpoints to the backend API spec. Then connected the app to them: recordings are uploaded and analysed for real, and the Analysis and History screens show what the API returns instead of mock data. Home greets the logged-in user by name.

---

## Chore: Backend API spec for sounds and analyses

### Files Modified

#### `docs/api-spec.md`

- Added `POST /sounds/`, `GET /analyses/` and `GET /analyses/{analysis_id}/`: requests, responses, errors, and how to convert the spectrogram to the app's `SpectrogramData`.
- Noted the current backend gaps that affect the app, such as `category` always being `null`.

---

## Feature: Sound upload, analysis report and history from the API

### Files Created

| File | Purpose |
| ---- | ------- |
| `src/types/analysis.ts` | The analysis as the screens use it. |
| `src/services/parseAnalysis.ts` | Turns an API analysis into that type and decodes the spectrogram. Tolerates missing fields, because an AI model writes the result. |
| `src/services/recordingFile.ts`, `recordingFile.web.ts` | Open a recording as something `fetch()` can upload. |
| `src/hooks/useReport.ts` | Loads one analysis for the report. |
| `src/hooks/useHistory.ts` | Loads the history page by page. |
| `src/utils/analysisStatus.ts`, `src/utils/formatDate.ts` | Color, icon and label per category, and the date format, shared by both screens. |
| `src/components/EmptyState/index.tsx` | Icon, message and small button for empty and error states. |
| `docs/screenshots/sound-analysis-flow.gif` | Recording of the flow. |

### Files Modified

#### `src/services/api.ts`

- Requests can send a `FormData` body, set their own timeout, and be cancelled with an `AbortSignal`.

#### `src/services/analysis.ts`

- Replaced the 7 second mock with `POST /sounds/` (timeout 15 s -> 120 s, because the analysis runs inside the request).
- If the session turns out to have ended, the recording is sent again as a guest instead of failing.
- Added `getAnalysis` and `listAnalyses`.

#### `src/screens/Analysis/index.tsx`

- Shows the real cause, confidence, other possibilities, explanation and advice, colored by category.
- Opens at once with the result the app already has, and loads the spectrogram separately. Without one it says so.
- Added loading, error and unavailable states, and "Record again" for an unclear recording or an unfinished analysis.

#### `src/screens/History/index.tsx`

- Loads 10 analyses at a time while scrolling, with pull to refresh. With a filter on, it loads the remaining pages, because the API can't filter.
- Guests see a "Sign in" prompt.

#### `src/screens/Analyzing/index.tsx`, `src/hooks/useAnalysis.ts`

- Shows the API's own message when it rejects the recording (e.g. too short), without a "Try again" button.

#### `src/screens/Home/index.tsx`

- Recording again right after a report opens no longer loses the new recording.

#### `src/hooks/useCarRecorder.ts`

- Recording stops by itself at 29.5 seconds, because the API rejects anything over 30.
- The web build records M4A instead of WebM where the browser can, because the API doesn't take WebM.

#### `package.json`

- Added `expo-file-system` (~58.0.18). Expo's `fetch()` can't upload the usual `{ uri, name, type }` object.

#### `docs/api-spec.md`

- Ticked the three endpoints, corrected the upload example, and added three items to the pending backend changes.

### Files Deleted

- `src/services/mockSpectrogram.ts`: replaced by the spectrogram from the API.

---

## Chore: Remove the admin user endpoints from the API spec

The backend replaced `/users/` and `/users/{user_id}/` with admin-only endpoints under `/admin/`. The app never used them.

### Files Modified

#### `docs/api-spec.md`

- Removed the "Users (admin only)" section and changed the pagination example to `/analyses/`.

---

## Chore: Add the current user endpoint to the API spec

### Files Modified

#### `docs/api-spec.md`

- Added `GET /users/me/`, which the backend now has, and removed it from the pending backend changes. The app doesn't call it yet, so Home still greets everyone with "Hi there,".

---

## Feature: Greet the user by name on Home

Connects `GET /users/me/`. Home says "Hi Abhaya," when logged in. Guests, accounts without a name, and failed requests get "Hi there,".

### Files Created

| File | Purpose |
| ---- | ------- |
| `src/services/currentUser.ts` | Loads the user and keeps it in memory. A reply that arrives after the account changed is ignored. |
| `src/hooks/useCurrentUser.ts` | The logged-in user, or `null`. Loads it when it is missing. |

### Files Modified

#### `src/components/HomeHeader/index.tsx`

- Shows the first word of `first_name`, on one line.

#### `src/services/auth.ts`

- Signup keeps the user it gets back, so it needs no extra request. Login and logout clear the previous user.

#### `docs/api-spec.md`

- Ticked `GET /users/me/`, and noted that `last_name` is also empty after signing up with a single name.

---

## Change: Default API address

So a phone on the same Wi-Fi reaches the backend without setting `EXPO_PUBLIC_API_URL`, which still overrides it.

### Files Modified

#### `src/services/api.ts`

- Default host from `http://localhost:8000` to `http://192.168.1.81:8000`.

#### `README.md`

- Updated the address and the examples.

---

## Chore: Add the original recording to the API spec

### Files Modified

#### `docs/api-spec.md`

- Added `audio_url` to the analysis detail, and `GET /analyses/{analysis_id}/audio/`, which returns the original recording. The backend has both; the app doesn't use them yet.

---

## Decisions Made

1. **Fonts load once at the root.** `expo-splash-screen` keeps the native splash visible until `useFonts` resolves.
2. **The app works without an account.** Nothing sends a guest ID yet.
3. **Icons come from `lucide-react-native` and `@expo/vector-icons`.**
4. **Route wrappers are thin.** Each route file only imports and renders the screen component.
5. **`expo-audio` instead of `react-native-audio-recorder-player`.** It is included in Expo Go, so recording can be tested without a development build.
6. **The recording animation uses Reanimated.** It updates continuously, so it runs on the UI thread. Existing screens keep React Native's `Animated`.
7. **Typing animation** implemented via `useTypingAnimation` hook with `setTimeout` loop.
8. **The loading screen is part of Home, not a route.** The recording stays in Home's state, so it survives a cancel or a failure without being passed between screens.
9. **API calls use the built-in `fetch()` only.** No HTTP library such as axios.
10. **The spectrogram takes dB values, not an image or raw audio.** The layout matches librosa's `power_to_db(melspectrogram(...))`, so a backend can send it as plain JSON, and the app controls the colours.
11. **Requests that expire together share one refresh, and only a `401` from the refresh ends the session.** Each refresh token works once. After a network or server error the tokens are kept.
12. **Tokens go in SecureStore, not AsyncStorage.** AsyncStorage isn't encrypted, and the refresh token works for 30 days.
13. **No mock data as a fallback.** A made-up spectrogram or history next to a real diagnosis would mislead people, so the screens say what is missing.

---

## Known Issues Left

1. **History is empty for now.** The backend doesn't save who uploaded a sound, so the list returns nothing and the detail returns `404`.
2. **No spectrogram on new reports for now.** The upload response doesn't include it, and the detail returns `404` (see 1). Guests can't use the detail endpoint at all.
3. **The app doesn't poll.** It needs to once the backend moves the analysis to the background.
4. **A guest's report is gone once it is closed.** Nothing is saved on the phone.
5. **Not tested on a phone or against the real backend.** The flow ran in Chromium against a stand-in API that follows the spec. The iOS and Android bundles build. The recording level range (-50 to -5 dB) may need tuning on real devices.
6. **Other backend changes are pending.** See the list at the bottom of `docs/api-spec.md`. "Forgot password?" does nothing until its endpoint exists.
7. **iOS may keep the tokens after an uninstall**, so a reinstalled app can start signed in.

---

## Session: 2026-12-30

### Summary

Added a player to the Analysis screen, to try how it looks and feels. It plays the recording that is still on the phone, or downloads the original for reports opened from History. Also updated the API spec to match the backend.

---

## Feature: Play the recording on the Analysis screen

From user feedback: the report had no way to hear the sound. The player sits right above the spectrogram, and a line moves across the spectrogram while it plays. Without a recording the player is hidden.

### Files Created

| File | Purpose |
| ---- | ------- |
| `src/hooks/usePlayback.ts` | Play, pause, and position of a recording. Moved out of `ClipPlayer`, so the spectrogram can follow the same position. |
| `src/screens/Analysis/RecordingPlayback.tsx` | The player and the spectrogram below it. Separate, so playing doesn't re-render the whole report. |

### Files Modified

#### `src/components/ClipPlayer/index.tsx`, `src/components/RecordingPopup/index.tsx`

- `ClipPlayer` gets its state from the new `playback` prop. The pop-up looks and works as before.

#### `src/components/Spectrogram/index.tsx`

- Added `progress`, which draws the line.

#### `src/screens/Analysis/index.tsx`

- Shows the player if the recording is available. It replaces the duration badge, because it shows the duration too.

#### `src/services/analysis.ts`, `src/screens/Home/index.tsx`

- The recording behind the latest report is kept in memory for the player.

---

## Feature: Play the original recording in reports from History

Connects `GET /analyses/{analysis_id}/audio/`. The recording downloads when the report opens, and the play button shows a spinner until it is ready. If the download fails, the report offers "Try again"; if the server has no recording, the player is hidden.

### Files Created

| File | Purpose |
| ---- | ------- |
| `src/hooks/useReportRecording.ts` | Picks the clip still on the phone, or downloads the original. The duration and waveform of a download come from the spectrogram, because the API doesn't send them. |

### Files Modified

#### `src/services/api.ts`

- Added the `read` option, for responses that aren't JSON. Token refresh and timeouts work the same.

#### `src/services/analysis.ts`, `src/services/recordingFile.ts`, `src/services/recordingFile.web.ts`

- Added `downloadRecording`, `saveRecording` and `deleteRecording`. The copy is temporary and is deleted when the report closes.

#### `src/components/ClipPlayer/index.tsx`, `src/hooks/usePlayback.ts`, `src/screens/Analysis/RecordingPlayback.tsx`, `src/screens/Analysis/index.tsx`

- Added the loading state and the failed message.

#### `docs/api-spec.md`

- Marked the audio endpoint as done. Removed the notes about uploads without an owner and `category` always being `null`, which the backend has fixed.

---

## Decisions Made

1. **Fonts load once at the root.** `expo-splash-screen` keeps the native splash visible until `useFonts` resolves.
2. **The app works without an account.** Nothing sends a guest ID yet.
3. **Icons come from `lucide-react-native` and `@expo/vector-icons`.**
4. **Route wrappers are thin.** Each route file only imports and renders the screen component.
5. **`expo-audio` instead of `react-native-audio-recorder-player`.** It is included in Expo Go, so recording can be tested without a development build.
6. **The recording animation uses Reanimated.** It updates continuously, so it runs on the UI thread. Existing screens keep React Native's `Animated`.
7. **Typing animation** implemented via `useTypingAnimation` hook with `setTimeout` loop.
8. **The loading screen is part of Home, not a route.** The recording stays in Home's state, so it survives a cancel or a failure without being passed between screens.
9. **API calls use the built-in `fetch()` only.** No HTTP library such as axios.
10. **The spectrogram takes dB values, not an image or raw audio.** The layout matches librosa's `power_to_db(melspectrogram(...))`, so a backend can send it as plain JSON, and the app controls the colours.
11. **Requests that expire together share one refresh, and only a `401` from the refresh ends the session.** Each refresh token works once. After a network or server error the tokens are kept.
12. **Tokens go in SecureStore, not AsyncStorage.** AsyncStorage isn't encrypted, and the refresh token works for 30 days.
13. **No mock data as a fallback.** A made-up spectrogram or history next to a real diagnosis would mislead people, so the screens say what is missing.
14. **A report's recording is downloaded, not streamed.** The endpoint needs a token and doesn't support range requests. The app builds the address from the analysis id instead of using `audio_url`, so the token only goes to the configured server.

---

## Known Issues Left

1. **Guests get no spectrogram.** The upload response doesn't include it, and the detail endpoint needs an account.
2. **The app doesn't poll.** It needs to once the backend moves the analysis to the background.
3. **A guest's report is gone once it is closed.** Nothing is saved on the phone.
4. **Not tested on a phone or against the real backend.** The flows, including History playback, ran in Chromium against a stand-in API that follows the spec. The iOS and Android bundles build. The recording level range (-50 to -5 dB) may need tuning on real devices.
5. **Other backend changes are pending.** See the list at the bottom of `docs/api-spec.md`. "Forgot password?" does nothing until its endpoint exists.
6. **iOS may keep the tokens after an uninstall**, so a reinstalled app can start signed in.

---

_Last updated: 2026-12-30_
