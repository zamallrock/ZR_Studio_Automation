---
name: zr-motion
description: >-
  ZR Motion studio standard for Remotion motion-graphics videos (9:16 vertical
  1080x1920 Safe-Zone default in ZR_Studio_Automation, Violet-Cyan-Amber+Grey
  palette, CameraRig and 2.5D motion primitives, mandatory phone/laptop/visual
  rules, @zamallrock watermark, and Indonesian Gemini TTS Charon voiceover
  without edge-tts fallback). Use whenever creating, scripting, voicing, or
  rendering a ZR Motion / motion-grafik video.
---

# ZR Motion

Self-contained motion-graphics production skill for Remotion (Antigravity Remote Linux, macOS, and Windows). Everything lives inside this skill folder so deleting `.agents/skills/zr-motion` cleanly removes it without touching global configs.

## Core Standards (Always Enforce)

1. **Default Aspect Ratio:** Vertical **`9:16` (`1080x1920`, `30 fps`)** with centered safe-zone stage (`paddingTop: 215px`, `paddingBottom: 540px`, `paddingLeft: 64px`, `paddingRight: 88px`; active stage `928x1165`), matching `zr_engine/src/Root.tsx`, `AutoVideo.tsx`, and `tools/quality_gate.py`. Optional standalone overrides outside `ZR_Studio_Automation`: `2:3` (`1080x1620`), `16:9` (`1920x1080`), or `1:1`.
2. **Default Palette:** **Violet · Cyan · Amber + Grey** (`bgDeep: "#060714"`, Violet `#8B5CF6`/`#A78BFA`, Cyan `#22D3EE`/`#38BDF8`, Slate Grey `#64748B`/`#94A3B8`/`#1E293B`, Amber `#FBBF24`).
3. **Every Beat Must Be Visual:**
   - **HP / Smartphone topics:** Use animated `PhoneMockup.tsx` (`tapCues`, mobile UI).
   - **Laptop / PC / Web / Terminal topics:** Use animated `LaptopMockup.tsx` (`"laptop"` or `"desktop"`, `cursorCues`).
   - **Other topics:** Use animated diagrams, node graphs, meters, or SVG path illustrations instead of plain static text cards.
4. **Cinematic Motion & Audio:** Wrap every scene in `CameraRig` (with explicit `sceneDurationFrames` and capped subtle blur), use `AtmosphereLayer`, `FluidCard`, `KineticText`, `MotionFX`, `Bricolage Grotesque` + `Plus Jakarta Sans` + `IBM Plex Mono`, plus studio 48 kHz stereo `hook-impact.mp3`, `whoosh.mp3`, `focus.mp3`, `outro-stinger.mp3`, and ducked seamless-loop `bgm.mp3` (`256 kbps`).
5. **Hook Intro & Voice-Synced Branded Outro (Unique Per Topic):**
   - **3-Second Scroll-Stopper Hook:** Start narration with a punchy 8-18 word curiosity/problem line (no filler like *"Halo guys"*, *"Di video kali ini"*, or *"Tahukah kamu"*), paired with `cover_intro_frames: 15` animated `AutoThumbnail` intro + `sfx/hook-impact.mp3` (frame 0 stays 100% sharp and opaque). Before running voiceover, pass `python3 tools/quality_gate.py --mode motion --copy-only` so title length (`<= 40` mobile / `<= 60` desktop core), cover words (`2-4`, no duplicate words), and opening hook checks return `"ok": true`.
   - **Voice-Synced `OutroScene` + 4-Style CTA Rotation:** End narration with 1 natural 7-11 word closing CTA line tailored to today's topic, rotating `outro.cta_style` across `"save_follow"`, `"comment_trigger"`, `"share_friend"`, and `"next_episode"` (check `content/motion/history.json` so consecutive days never repeat). Set `outro.voice_synced: true` and `outro.tail_sec: 0.85`; `tools/build_voiceover.py` snaps `outro_start_frame` directly to the start of the spoken CTA sentence so `OutroScene`, ducked `sfx/outro-stinger.mp3` (`0.34`), spoken CTA captions, and the `0.85s` BGM swell/fade-out stay tightly synced. Keep a persistent `@zamallrock` glass badge at `bottom: 330px`.
6. **Watermark (`@zamallrock`), Caption Pill & Maskot Robot ZR:**
   - Watermark: `badge-zamallrock-glass.png` (or `dark`/`light` variants) at **`width: 210px`**, `bottom: 330px`, opacity `0.96` on `9:16` Safe-Zone (optional standalone overrides outside `ZR_Studio_Automation`: `width: 180px`, `bottom: 24px` on `2:3`; `width: 190px`, `bottom: 24px, right: 44px` on `16:9`).
   - Caption Pill (`<SceneCaptions />`): Dark glass pill (`rgba(10, 6, 22, 0.88)`) with `#C084FC` active-word highlight & `#070510` bold text at `bottom: 396px`, `maxWidth: 920px` on `9:16` Safe-Zone (pass `bottomPx={106}` for standalone `2:3`).
   - Maskot Robot ZR (`<RobotZRBuddy cues={[...]} />`): Always accompanies watermark (`size: 112-118px`, `<= 25%` frame width), glances at active card/content, limits reactions to max 1 hop/nod per sentence, and follows key explanation cues (`lookX`/`lookY`, half-head peeks `size: 136-148px`).
7. **Indonesian Voiceover (`Charon`, NO `edge-tts` Fallback):**
   - Generate via `python3 .agents/skills/zr-motion/scripts/make_voiceover.py "<script>" "<output.mp3>"` (or `python tools/build_voiceover.py --mode motion` inside `ZR_Studio_Automation`).
   - Uses Gemini 3.8 Flash TTS (`gemini-3.8-flash-tts`) with automatic multi-key rotation from environment variables or `.env` files.
   - **STRICT:** Never fall back to `edge-tts`. If `make_voiceover.py` exits with code `42` (`ALL_GEMINI_KEYS_LIMITED`), **STOP immediately and notify the user**.

For full art-direction specs, `9:16` safe-zone numbers, and script tone rules, read [art-direction.md](./references/art-direction.md).
For exact TypeScript props and exports of all 11 primitives, read [motion-primitives.md](./references/motion-primitives.md).

## Workflow: Produce a Video in `zr_engine/`

1. **Use `zr_engine/` directly:** `zr_engine/` is the single source of truth for `package.json`, `tsconfig.json`, `remotion.config.ts`, `src/motion/`, `src/shared/`, and `public/` (fonts, credit badges, `bgm.mp3`, `focus.mp3`, `whoosh.mp3`, and `robot/*.webp`). Do not duplicate `zr_engine/` into a second template folder.
   ```bash
   cd zr_engine
   npm ci --no-audit --no-fund || npm install --no-audit --no-fund
   ```
2. **Write conversational Indonesian script:** Casual creator tone (*"kamu"*, *"bikin"*, *"pakai"*, *"biar nggak"*), 6–14 word punchy sentences (reference: [voiceover-profile.json](./references/voiceover-profile.json)).
3. **Generate voiceover:**
   ```bash
   python3 ../.agents/skills/zr-motion/scripts/make_voiceover.py "<script>" "public/audio/vo.mp3"
   ```
4. **Build scenes in `src/`:** Import primitives from `./motion/` (`CameraRig`, `AtmosphereLayer`, `FluidCard`, `KineticWordStream`, `MaskedLineReveal`, `RollingCounter`, `PhoneMockup`, `LaptopMockup`, `RobotZRBuddy`, `RobotZRAnimated`, `PulseBeacon`, `LightSweepOverlay`, `KineticAccentBar`) and shared utilities from `../shared/` (`SceneCaptions`, `SPRING`, `EASE`).
5. **Verify & Render (HD):**
   ```bash
   npx remotion still <CompositionId> out/qa.png --frame=45
   npx remotion still <CompositionId> out/qa_outro.png --frame=<total_frames - 25>
   npx remotion render <CompositionId> out/final.mp4 --image-format=png --crf=12 --x264-preset=medium --codec=h264 --audio-codec=aac --audio-bitrate=256k --pixel-format=yuv420p --color-space=bt709
   ```
   Or preview interactively with `npx remotion studio` (on Android, use `zr-remotion` MCP tools instead of running `npm install` on `/storage/emulated/0`).
