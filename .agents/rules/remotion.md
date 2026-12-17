# Remotion 4.0 Frame-Deterministic Rules

Applies to all Remotion compositions in `zr_engine/` (`AutoVideo`, `AutoThumbnail`, `AutoAnimationThumbnail`) and skills `.agents/skills/zr-motion/` and `.agents/skills/zr-animation/`:

1. **Frame-deterministic animation (zero flicker):**
   - Never use CSS `transition`, CSS `@keyframes` / `animation`, Tailwind `animate-*` classes, `setTimeout`, `setInterval`, `Date.now()`, or `Math.random()`. Headless parallel rendering evaluates frames out of order, causing CSS or timer animations to flicker or freeze. Use Remotion's deterministic `random("seed")` if randomness is needed.
   - Drive 100% of motion from `useCurrentFrame()` and `useVideoConfig()` (`fps`, `width`, `height`, `durationInFrames`) using `spring()`, `interpolate(..., { extrapolateLeft: "clamp", extrapolateRight: "clamp" })`, `Easing`, and `<Sequence>`.
   - Keep `useCurrentFrame()` inside leaf animated components so static parent trees avoid unnecessary re-renders.

2. **Asset loading and visual verification:**
   - Place media assets in `zr_engine/public/` and reference them with `staticFile("...")` inside `<Img>` or `<Audio>` so Remotion waits for decoding before capturing frames.
   - Always render and inspect thumbnail and video QA stills before running full `npx remotion render`.

3. **Execution environment:**
   - Antigravity Remote (Linux cloud): Dependencies and Chromium install via `.agents/environment.json`. Render from `zr_engine/` with `npx remotion still` and `npx remotion render`.
   - Antigravity Android (local device): Do not run `npm install remotion` inside `/storage/emulated/0/` (`noexec`). Use the shared `$PREFIX/opt/remotion-engine` runtime.
