---
name: zr-motion
description: >-
  ZR Motion studio standard for Remotion motion-graphics videos (2:3 vertical
  1080x1620 default, Violet-Cyan-Amber+Grey palette, CameraRig and 2.5D motion
  primitives, mandatory phone/laptop/visual rules, @zamallrock watermark, and
  Indonesian Gemini TTS Charon voiceover without edge-tts fallback). Use whenever
  creating, scripting, voicing, or rendering a ZR Motion / motion-grafik video.
---

# ZR Motion

Self-contained motion-graphics production skill for Remotion (Antigravity Remote Linux, macOS, and Windows). Everything lives inside this skill folder so deleting `.agents/skills/zr-motion` cleanly removes it without touching global configs.

## Core Standards (Always Enforce)

1. **Default Aspect Ratio:** Vertical `2:3` (`1080×1620`, `30` or `60` fps), designed natively for `2:3` framing unless the user requests `9:16` (Safe-Zone), `16:9`, or `1:1`.
2. **Default Palette:** **Violet · Cyan · Amber + Grey** (`bgDeep: "#060714"`, Violet `#8B5CF6`/`#A78BFA`, Cyan `#22D3EE`/`#38BDF8`, Slate Grey `#64748B`/`#94A3B8`/`#1E293B`, Amber `#FBBF24`).
3. **Every Beat Must Be Visual:**
   - **HP / Smartphone topics:** Use animated `PhoneMockup.tsx` (`tapCues`, mobile UI).
   - **Laptop / PC / Web / Terminal topics:** Use animated `LaptopMockup.tsx` (`"laptop"` or `"desktop"`, `cursorCues`).
   - **Other topics:** Use animated diagrams, node graphs, meters, or SVG path illustrations instead of plain static text cards.
4. **Cinematic Motion:** Wrap every scene in `CameraRig` (with explicit `sceneDurationFrames`), use `AtmosphereLayer`, `FluidCard`, `KineticText`, `MotionFX`, `Bricolage Grotesque` + `Plus Jakarta Sans` + `IBM Plex Mono`, plus `whoosh.mp3`, `focus.mp3`, and ducked `bgm.mp3`.
5. **Watermark (`@zamallrock`), Caption Pill & Maskot Robot ZR:**
   - Watermark: `badge-zamallrock-glass.png` (or `dark`/`light` variants) at **`width: 180px`**, `bottom: 24px`, opacity `0.85–0.92` on `2:3` (`bottom: 330px` on `9:16` Safe-Zone; `width: 190px`, `bottom: 24px, right: 44px` on `16:9`).
   - Caption Pill (`<SceneCaptions />`): Dark glass pill (`rgba(10, 6, 22, 0.88)`) with `#C084FC` active-word highlight & `#070510` bold text at `bottom: 106px` on `2:3` (`bottom: 396px` on `9:16` Safe-Zone).
   - Maskot Robot ZR (`<RobotZRBuddy cues={[...]} />`): Always accompanies watermark (`size: 112–118px`), follows every explanation cue with squash-and-stretch hops, eye look tracking (`lookX`/`lookY`), and half-head peeks (`size: 136–148px`).
6. **Indonesian Voiceover (`Charon`, NO `edge-tts` Fallback):**
   - Generate via `python3 .agents/skills/zr-motion/scripts/make_voiceover.py "<script>" "<output.mp3>"` (or `python tools/build_voiceover.py --mode motion` inside `ZR_Studio_Automation`).
   - Uses Gemini 3.8 Flash TTS (`gemini-3.8-flash-tts`) with automatic multi-key rotation from environment variables or `.env` files.
   - **STRICT:** Never fall back to `edge-tts`. If `make_voiceover.py` exits with code `42` (`ALL_GEMINI_KEYS_LIMITED`), **STOP immediately and notify the user**.

For full art-direction specs, `9:16` safe-zone numbers, and script tone rules, read [art-direction.md](./references/art-direction.md).
For exact TypeScript props and exports of all 11 primitives, read [motion-primitives.md](./references/motion-primitives.md).

## Workflow: Start a New Video Project

*(Inside `ZR_Studio_Automation`, use `zr_engine/` directly instead of scaffolding a new folder.)*

1. **Scaffold from template (for new standalone projects):** Copy `./resources/template-remotion-2x3/` to `<project-dir>/` (already includes `package.json`, `tsconfig.json`, `remotion.config.ts`, `src/motion/`, and `public/` with fonts, credit badges, `bgm.mp3`, `focus.mp3`, `whoosh.mp3`).
   ```bash
   cp -r .agents/skills/zr-motion/resources/template-remotion-2x3 ./<project-dir>
   cd ./<project-dir>
   npm install
   ```
2. **Write conversational Indonesian script:** Casual creator tone (*"kamu"*, *"bikin"*, *"pakai"*, *"biar nggak"*), 6–14 word punchy sentences (reference: [voiceover-profile.json](./references/voiceover-profile.json)).
3. **Generate voiceover:**
   ```bash
   python3 ../.agents/skills/zr-motion/scripts/make_voiceover.py "<script>" "public/audio/vo.mp3"
   ```
4. **Build scenes in `src/`:** Import primitives from `./motion/` (`CameraRig`, `AtmosphereLayer`, `FluidCard`, `KineticWordStream`, `MaskedLineReveal`, `RollingCounter`, `PhoneMockup`, `LaptopMockup`, `RobotZRBuddy`, `RobotZRAnimated`, `SceneCaptions`, `PulseBeacon`, `LightSweepOverlay`, `KineticAccentBar`, `SPRING`, `EASE`).
5. **Verify & Render:**
   ```bash
   npx remotion still <CompositionId> out/qa.png --frame=30
   npx remotion render <CompositionId> out/final.mp4 --crf=18
   ```
   Or preview interactively with `npx remotion studio` (on Android, use `agy-remotion` MCP tools instead of running `npm install` on `/storage/emulated/0`).
