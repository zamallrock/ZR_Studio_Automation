# ZR Motion Art Direction, Format & Voiceover Standard

## 1. Indonesian Voiceover & Multi-API Policy
- **Primary & Only Engine:** Gemini 3.8 Flash TTS (`gemini-3.8-flash-tts`, `Charon` by default) via [make_voiceover.py](../scripts/make_voiceover.py) with FFmpeg close-mic studio mastering (`48 kHz`, `256 kbps`, `-15 LUFS`, `LRA ~4.5 LU`).
- **Key Discovery Order:** `make_voiceover.py` checks `./api/.env`, `./.env`, `.agents/skills/zr-motion/scripts/.env`, and `~/.gemini/config/voice-references/.env`, rotating automatically across `GEMINI_API_KEY`, `GEMINI_API_KEY_1..N`, and comma-separated `GEMINI_API_KEYS` on `429`/server errors.
- **STRICT NO `edge-tts` FALLBACK:** Never fall back to `edge-tts` (automatically or manually). If all configured Gemini API keys fail or hit quota (`exit 42`), **STOP immediately and notify the user**.
- **Reference Tone:** [voiceover-profile.json](./voiceover-profile.json).
- **Script Writing Tone:** Casual, warm, confident young Indonesian creator talking directly to a friend (*"kamu"*, *"bikin"*, *"pakai"*, *"biar nggak"*, *"tinggal..."*, *"simpan dulu biar nggak lupa"*), short punchy 6–14 word sentences. Never stiff newsreader prose. Open with a 6–12 word scroll-stopper hook (zero filler) and close with 1 natural 7–11 word topic-specific CTA sentence synced to Voice-Synced `OutroScene` (`outro.voice_synced: true`, `outro.tail_sec: 0.85`, rotating `outro.cta_style` across `"save_follow"`, `"comment_trigger"`, `"share_friend"`, and `"next_episode"` with unique `kicker`/`headline`/`subline`/`cta_pills`/`robot_mood` per episode).

## 2. Default Aspect Ratio & `@zamallrock` Watermark
- **Default Format in `ZR_Studio_Automation`:** Vertical **`9:16` (`1080x1920`)**, `30 fps` Safe-Zone Layout (enforced by `zr_engine/src/Root.tsx`, `AutoVideo.tsx`, and `tools/quality_gate.py`). Full-bleed background + centered safe-zone stage (`paddingTop: 215px`, `paddingBottom: 540px`, `paddingLeft: 64px`, `paddingRight: 88px`; active stage `928x1165`; `OutroScene` uses `paddingBottom: 550px`, `paddingRight: 72px`) so hero visuals never touch captions (`bottom: 396px`), `@zamallrock` badge (`bottom: 330px`), or TikTok/Reels/Shorts UI.
- **Optional Standalone Overrides (outside `ZR_Studio_Automation`):** Vertical `2:3` (`1080x1620`) or horizontal `16:9` (`1920x1080`) only when explicitly requested.
- **Mandatory Credit Badge:** Official `@zamallrock` ZR Glass Pill from `zr_engine/public/credit/`:
  - Default: `badge-zamallrock-glass.png` (or `.svg`).
  - Bright/white scenes: `badge-zamallrock-dark.png`.
  - Dark editorial contrast: `badge-zamallrock-light.png`.
  - **Sizing & Placement (never oversized):**
    - Vertical `9:16` (`1080x1920`, Safe-Zone default): `width: 210px`, centered at `bottom: 330px`, opacity `0.96`.
    - Vertical `2:3` (`1080x1620`, standalone override only): `width: 180px`, centered near bottom (`bottom: 24px`), opacity `0.85-0.92`.
    - Horizontal `16:9` (`1920x1080`, standalone override only): `width: 190px`, bottom-right (`bottom: 24px, right: 44px`).
- **Mandatory Roaming Robot ZR Mascot (`<RobotZRBuddy cues={[...]} />`):**
  - Always include `<RobotZRBuddy cues={[...]} />` (with `RobotZRAnimated.tsx`) in **every video** as the lively, expressive companion to `@zamallrock`.
  - Starts perched playfully beside the watermark (`size: 112-118px`), then actively follows explanation cues across the video, hopping with squash-and-stretch, looking toward UI/diagrams (`lookX`/`lookY`), cheering (`mood: "happy" | "excited"`), and peeking half-head (`size: 136-148px`, `pose: "peek-left" | "peek-right" | "peek-top" | "peek-behind-top"`) without blocking content or subtitles.
- **Mandatory `@zamallrock` Word-Highlight Caption Pill (`<SceneCaptions />`):**
  - Use `<SceneCaptions />` matching `zamallrock-intro.mp4`: dark rounded glass pill (`rgba(10, 6, 22, 0.88)`, border `rgba(216, 180, 254, 0.22)`, `borderRadius: 24`), spring-pop line transitions, 3-5 words per line, active spoken word highlighted inside a `#C084FC` pill with dark `#070510` bold text, past words crisp `#F8FAFC`, upcoming words `rgba(226, 232, 240, 0.72)`.
  - Positioned at `bottom: 396px`, `maxWidth: 920px` on `9:16` Safe-Zone default (pass `bottomPx={106}` only for standalone `2:3`).

## 3. Three Motion Pillars (Mandatory on Every Video)

### Pillar A — Motion Art Direction
- **Default Color Palette (Violet · Cyan · Amber + Grey):**
  - Background Deep: `#060714`
  - Hero Violet: `#8B5CF6` / `#A78BFA`
  - Hero Cyan: `#22D3EE` / `#38BDF8`
  - Cool Slate Grey (surfaces, borders, device frames, inactive states, supporting hierarchy): `#64748B` / `#94A3B8` / `#1E293B`
  - Warm Amber (selective focal badges, key highlights, tap/click cues, finale peaks): `#FBBF24`
- **Mandatory Visual Rules by Topic (Every Beat MUST Be Visual):**
  1. **Smartphone / HP topics (`PhoneMockup.tsx`):** Always include an animated smartphone screen visual (interactive UI screen, toggles, notifications, `TapCue` ripples).
  2. **Computer / Laptop / PC topics (`LaptopMockup.tsx`):** Always include an animated `"laptop"` or `"desktop"` monitor visual (window chrome, UI/terminal/browser screen, and animated `CursorCue` clicks).
  3. **All other topics ("Semua Penjelasan Ada Visualnya"):** Never use plain text paragraphs or static text cards alone — every single beat MUST feature an explanatory animated visual (node flow diagram, SVG illustration/path drawing, meter/chart, comparison card with icons, or staged UI metaphor).
- **Typography (`zr_engine/public/fonts/`):**
  - Display headlines: `Bricolage Grotesque` (`600`, `700`, `800`)
  - Body UI: `Plus Jakarta Sans` (`400`, `500`, `600`, `700`)
  - Code / data / labels: `IBM Plex Mono` (`400`, `500`, `600`)

### Pillar B — Motion Effects (`src/motion/`)
- **Kinetic Typography (`KineticText.tsx`):** Masked line/word reveals (`3–5` frame stagger overlap), velocity skew, highlighted focal keywords, exponential `RollingCounter`.
- **2.5D Tactile Surfaces (`FluidCard.tsx`, `PhoneMockup.tsx`, `LaptopMockup.tsx`):** Perspective tilt entrances (`rotateX`/`rotateY`), diagonal specular light sweeps, top rim glow, continuous buoyancy float.
- **Volumetric Atmosphere & Optical FX (`AtmosphereLayer.tsx`, `MotionFX.tsx`):** Continuous 3-layer radial aurora + parallax dot-grid + floating bokeh + `PulseBeacon` + `LightSweepOverlay` + `KineticAccentBar` + subtle anti-banding luminance texture, synced with studio `hook-impact.mp3`, `whoosh.mp3`, `focus.mp3`, `outro-stinger.mp3`, and ducked seamless-loop `bgm.mp3` (`256 kbps`).

### Pillar C — Cinematic Camera (`CameraRig.tsx`, `easing.ts`)
- Wrap every beat/scene in `CameraRig` (`zoom-in`, `zoom-out`, `whip-up`, `whip-left`, `dolly-left`, `dolly-right` with `sceneDurationFrames` passed explicitly and capped subtle motion blur `maxBlurPx <= 1.6`, `0` on Scene 1 hook and `OutroScene`) using studio springs (`SPRING.silk`, `SPRING.snappy`, `SPRING.elastic`, `SPRING.heavy`, `SPRING.whip`) and curves (`EASE.expoOut`, `EASE.quintOut`, `EASE.expoIn`, `EASE.whipInOut`, `EASE.anticipate`).
- Render master MP4 in crisp HD: `--image-format=png --crf=12 --x264-preset=medium --codec=h264 --audio-codec=aac --audio-bitrate=256k --pixel-format=yuv420p --color-space=bt709`.
