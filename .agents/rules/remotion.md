# Remotion 4.0 Frame-Deterministic and Anti-Glitch Rules

Applies to all compositions in `remotion-app/` (`AutoVideo`, `AutoThumbnail`, `AutoCartoon`, `AutoCartoonThumbnail`) and skills `.agents/skills/zr-motion/` and `.agents/skills/zr-cartoon/`:

1. **Frame-deterministic animation (zero flicker):**
   - Never use CSS `transition`, CSS `@keyframes` / `animation`, Tailwind `animate-*` classes, `setTimeout`, `setInterval`, `Date.now()`, or `Math.random()`. Headless parallel rendering evaluates frames out of order, causing CSS or timer animations to flicker or freeze. Use Remotion's deterministic `random("seed")` if randomness is needed.
   - Drive 100% of motion from `useCurrentFrame()` and `useVideoConfig()` (`fps`, `width`, `height`, `durationInFrames`) using `spring()`, `interpolate(..., { extrapolateLeft: "clamp", extrapolateRight: "clamp" })`, `Easing`, and `<Sequence>`.
   - Keep `useCurrentFrame()` inside leaf animated components so static parent trees avoid unnecessary re-renders.

2. **Anti-glitch 2D cartoon rendering (zero tile glitch and zero black flash):**
   - Wrap every cartoon beat in `SmoothCartoonCam` (pure 2D `translate3d` and `scale` only).
   - Never apply CSS `filter: blur()`, 3D `perspective()`, or `rotateX`/`rotateY` to full-screen `1080x1920` cartoon SVG backdrops or characters, because software Chromium (`swangle`) can produce duplicated Skia tile artifacts.
   - Always overlap consecutive cartoon `<Sequence>` beats by `12` frames so incoming scenes land cleanly on top of outgoing scenes with 0 black frames (verified by `tools/quality_gate.py`).
   - Pass `--concurrency=1` when rendering `AutoCartoon` on CPU or software WebGL environments (`swangle`).

3. **Asset loading and visual verification:**
   - Place media assets in `remotion-app/public/` and reference them with `staticFile("...")` inside `<Img>` or `<Audio>` so Remotion waits for decoding before capturing frames.
   - Always render and inspect both thumbnail and video QA stills before running full `npx remotion render`.

4. **Execution environment:**
   - Antigravity Remote (Linux cloud): Dependencies and Chromium install via `.agents/environment.json`. Render from `remotion-app/` with `npx remotion still` and `npx remotion render`.
   - Antigravity Android (local device): Do not run `npm install remotion` inside `/storage/emulated/0/` (`noexec`). Use the shared `$PREFIX/opt/remotion-engine` runtime.
