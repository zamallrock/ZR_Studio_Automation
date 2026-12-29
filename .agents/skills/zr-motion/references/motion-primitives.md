# ZR Motion Primitives Reference (`src/motion/`)

Primitives live directly in `zr_engine/src/motion/` (with shared `easing.ts` and `SceneCaptions.tsx` in `zr_engine/src/shared/`).

## 1. `easing.ts`
- `SPRING`: `silk` (`{ damping: 24, stiffness: 150, mass: 0.9 }`), `snappy` (`{ damping: 16, stiffness: 220, mass: 0.78 }`), `elastic` (`{ damping: 11, stiffness: 240, mass: 0.65 }`), `heavy` (`{ damping: 30, stiffness: 95, mass: 1.4 }`), `whip` (`{ damping: 22, stiffness: 290, mass: 0.6 }`).
- `EASE`: `expoOut`, `quintOut`, `expoIn`, `whipInOut`, `anticipate`.
- Helpers: `progressBetween(frame, startFrame, durationFrames, easing?)`, `staggeredSpring(frame, fps, index, options?)`, `curveVelocity(fn, frame)`, `microFloat(...)`.

## 2. `CameraRig.tsx`
Wrap each beat inside `<Sequence>` and pass `sceneDurationFrames` explicitly.
- `CameraTransitionStyle`: `"zoom-in" | "zoom-out" | "whip-up" | "whip-left" | "dolly-left" | "dolly-right"`
- Props (`CameraRigProps`): `children`, `enterStyle?` (`"zoom-in"`), `exitStyle?` (`"zoom-in"`), `enterFrames?` (`22`), `exitFrames?` (`18`), `driftScale?` (`0.045`), `panX?` (`0`), `panY?` (`0`), `noExit?`, `sceneDurationFrames?`.

## 3. `AtmosphereLayer.tsx`
Continuous 3-layer volumetric radial aurora + parallax dot-grid + floating bokeh particles (GPU-friendly, avoids expensive CSS blur / SVG `feTurbulence`).
- Props (`AtmosphereLayerProps`): `primaryColor: string`, `secondaryColor: string`, `bgDeep: string`.

## 4. `FluidCard.tsx`
2.5D perspective card with tilt entrance, rim highlight, specular sweep, and subtle float.
- Props (`FluidCardProps`): `children`, `index?` (`0`), `startFrame?` (`8`), `stepFrames?` (`6`), `accentColor?` (`"#C084FC"`), `cardBg?`, `cardBorder?`, `tiltDirection?` (`"left" | "right" | "up"`), `glintDelay?` (`20`), `floatPhase?` (`0`), `style?`.

## 5. `KineticText.tsx`
- `MaskedLineReveal`: `children`, `startFrame?` (`0`), `durationFrames?` (`26`), `direction?` (`"up" | "down"`), `style?`.
- `KineticWordStream`: `text`, `highlightWords?`, `accentColor`, `accentGlow?`, `startFrame?` (`0`), `stepFrames?` (`4`), `fontSize?` (`78`), `fontFamily?` (`'Bricolage Grotesque'`), `align?` (`"left" | "center"`), `color?` (`"#F8FAFC"`), `lineHeight?` (`1.06`).
- `RollingCounter`: `from?` (`0`), `to`, `decimals?` (`0`), `prefix?`, `suffix?`, `startFrame?` (`0`), `durationFrames?` (`42`), `style?`.

## 6. `PhoneMockup.tsx`
Mandatory for smartphone/mobile app/settings explanations.
- `TapCue`: `{ frame: number; xPct: number; yPct: number; color?: string }`
- Props (`PhoneMockupProps`): `children`, `width?` (`430`), `height?` (`840`), `startFrame?` (`6`), `tiltDirection?` (`"left" | "right" | "up" | "none"`), `restingTiltDeg?` (`0`), `accentColor?` (`"#A78BFA"`), `secondaryColor?` (`"#22D3EE"`), `screenBg?`, `statusTime?`, `notchStyle?` (`"island" | "punch"`), `tapCues?: TapCue[]`, `style?`.

## 7. `LaptopMockup.tsx`
Mandatory for laptop/PC/desktop/browser/terminal explanations.
- `CursorCue`: `{ moveFromFrame: number; clickFrame: number; xPct: number; yPct: number; color?: string }`
- Props (`LaptopMockupProps`): `children`, `variant?` (`"laptop" | "desktop"`), `width?` (`880`), `screenHeight?` (`520`), `startFrame?` (`6`), `tiltDirection?` (`"left" | "right" | "up" | "none"`), `accentColor?`, `secondaryColor?`, `screenBg?`, `windowTitle?`, `showWindowChrome?`, `cursorCues?: CursorCue[]`, `style?`.

## 8. `MotionFX.tsx`
- `PulseBeacon`: `color`, `size?` (`120`), `startFrame?` (`0`).
- `LightSweepOverlay`: `color`, `startFrame?` (`0`), `durationFrames?` (`24`).
- `KineticAccentBar`: `color`, `secondaryColor?`, `startFrame?` (`6`), `width?` (`160`), `height?` (`5`).

## 9. `RobotZRAnimated.tsx`
Official `@zamallrock` Robot ZR component powered by transparent RGBA WebP artwork (`public/robot/robot-smirk.webp`, `robot-desk-work.webp`, `robot-desk-think.webp`) with a `4.0s` seamless `120`-frame loop at `30fps`, organic posture motion, rim glow, and desk/think crossfade.
- `RobotVariant`: `"smirk" | "desk" | "think"`
- `RobotMood`: `"smirk" | "idle" | "curious" | "happy" | "excited" | "peek" | "wink" | "starry" | "giggle" | "mindblown"`
- Props (`RobotZRAnimatedProps`): `size?` (`640`), `variant?` (`"smirk"`), `withAppTile?` (`false`), `playEntrance?` (`false`), `idPrefix?`, `mood?` (`"smirk"`), `showHands?`, `lookX?` (`0`), `lookY?` (`0`), `softBottomFade?` (`false`), `rimGlow?` (`true`), `style?`.

## 10. `RobotZRBuddy.tsx`
Story-aware `@zamallrock` companion wrapper around `RobotZRAnimated` using quadratic Bezier travel arcs, 3-frame anticipation crouch, velocity-coupled bank tilt, and cushioned landings.
- `BuddyPose`: `"stand" | "peek-right" | "peek-left" | "peek-top" | "peek-behind-top"`
- `BuddyCue`: `{ frame: number; x: number; y: number; pose?: BuddyPose; variant?: RobotVariant; mood?: RobotMood; lookX?: number; lookY?: number; size?: number; moveFrames?: number; zIndex?: number }`
- Props (`RobotZRBuddyProps`): `size?` (`180`), `cues?: BuddyCue[]`, `watermarkBottomPx?`, `watermarkWidthPx?`, `is9x16SafeZone?` (`false`), `opacity?` (`0.98`).

## 11. `SceneCaptions.tsx`
Signature `@zamallrock` dark-glass pill caption bar with spring-pop lines and per-word active highlight pill (`#C084FC`).
- Types: `CaptionToken` (`{ text, startFrame, endFrame }`), `CaptionLine` (`{ startFrame, endFrame, tokens }`).
- Helper: `buildAutoCaptionLines(text, startFrame, durationFrames, maxWordsPerLine?)`.
- Props (`SceneCaptionsProps`): `lines`, `accentColor?` (`"#C084FC"`), `sceneDurationFrames?`, `bottomPx?` (`106`; use `396` for `9:16` Safe-Zone), `paddingLeftPx?` (`52`), `paddingRightPx?` (`52`), `maxWidthPx?` (`920`), `fontSizePx?` (`36`), `fadeInDelayFrames?` (`0`).
