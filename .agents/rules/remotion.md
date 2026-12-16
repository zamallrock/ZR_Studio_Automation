# Remotion 4.0 Frame-Deterministic Rules

Applies to all compositions in `remotion-app/` and any Remotion templates in `.agents/skills/zr-motion/`:

1. **Mandatory Frame-Deterministic Animation (Zero-Flicker Guarantee):**
   - **NEVER use CSS `transition`, CSS `@keyframes` / `animation`, Tailwind `animate-*` classes, `setTimeout`, `setInterval`, `Date.now()`, or `Math.random()`** — headless parallel rendering evaluates frames out of order, so CSS/timer/random animations flicker or freeze (use Remotion's deterministic `random("seed")` if randomness is needed).
   - Drive **100% of motion** mathematically from `useCurrentFrame()` and `useVideoConfig()` (`fps`, `width`, `height`, `durationInFrames`) using `spring()`, `interpolate(..., { extrapolateLeft: "clamp", extrapolateRight: "clamp" })`, `Easing`, `<Sequence>`, and `@remotion/transitions` (`<TransitionSeries>`).
   - Keep `useCurrentFrame()` inside leaf animated components so static parent trees do not re-render unnecessarily every frame.

2. **Asset Loading & Visual Verification:**
   - Place assets inside `public/` and reference them with `staticFile("...")` inside Remotion `<Img>`, `<Audio>`, or `<OffthreadVideo>` components so frame capture waits for decoding.
   - Always render at least 1 keyframe with `npx remotion still` (or `remotion_still_render` when running on Android MCP) and inspect it visually before running full `npx remotion render`.

3. **Execution Environment:**
   - **Antigravity Remote (Linux cloud):** Dependencies & Chromium are provisioned automatically via `.agents/environment.json`. Render from `remotion-app/` using `npx remotion still` and `npx remotion render`.
   - **Antigravity Android (local device):** Do NOT run `npm install remotion` inside `/storage/emulated/0/` (`noexec`). Use the shared `$PREFIX/opt/remotion-engine` runtime via `agy-remotion` MCP tools (`remotion_still_render`, `remotion_render_video`).
