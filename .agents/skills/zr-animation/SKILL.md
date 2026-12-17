---
name: zr-animation
description: >-
  ZR Animation studio standard for @zamallrock 9:16 multi-style 2D animated
  explainer videos (Canvas2D dynamic style switching, safe-zone dark pill
  captions and glass watermark, Gemini 3.8 Flash TTS Charon without edge-tts
  fallback, offline DSP SFX + local BGM, and AutoAnimationThumbnail character
  hoodie ZR). Use whenever creating, scripting, voicing, rendering, or auditing
  a ZR Animation video in content/animation/.
---

# ZR Animation

Studio production skill for the `content/animation/` track inside `ZR_Studio_Automation`. Defines the `@zamallrock` visual, narrative, audio, thumbnail, and zero-error quality standards on top of the modular Canvas2D animation engine.

## Companion Skills (Activate Together)

- `kinetic-story-director`: Canvas2D engine (`engine/`) and scripts (`init_project.py`, `plan_and_audit.py`, `sfx_studio.py`, `render_video.py`).
- `character-acting-2d`: 2-bone IK grounded poses, anticipation/overshoot/settle, squash-and-stretch, and acting vocabulary.
- `multi-style-motion-gfx`: multi-style transitions, kinetic typography, rough sketch, collage 2.5D, and spatial 3D camera grammar.
- `visual-motion-critic`: visual QA checklist for `storyboard.jpg` and `motion_grid.jpg` before full render.
- `antislop` + `antislop-copywriting`: verifiable facts, zero invented statistics, zero em dashes, natural Indonesian storytelling.

## Track Boundaries (Never Cross)

- Work strictly inside `content/animation/`, `out/animation/project/`, `zr_engine/public/data/animation_episode.json`, and `zr_engine/src/animation/`.
- Never modify `content/motion/`, `zr_engine/src/motion/`, or `RobotZR` components.
- Always pass `--mode animation` to scripts in `tools/`.

## Core Standards (Always Enforce)

1. **Format & `@zamallrock` 9:16 Safe-Zone:**
   - Vertical `9:16` (`1080x1920`, `30 fps`).
   - Keep all focal subjects, characters, diagrams, and callouts strictly above **`y = 1420px`** so nothing collides with the `@zamallrock` dark glass caption pill (`rgba(10, 6, 22, 0.88)`, active word `#C084FC` with `#070510` bold text at `bottom: 396px`) or watermark (`badge-zamallrock-glass.png`, `width: 180px`, `bottom: 330px`).
2. **Script, Facts & Anti-Duplicate History:**
   - Read `content/animation/history.json` first so today's topic never repeats.
   - Choose one relatable, visually strong, verifiable topic (money psychology, marketing bias, how the brain works, digital habits, or sharp comparisons). Never fabricate numbers or fake studies.
   - Casual warm Indonesian storyteller tone ("kamu", "coba lihat", "padahal", "biar nggak", "simpan dulu"), 80 to 120 words, target duration `28-42s` (strictly `15-57.5s`).
3. **Multi-Style Timeline & Anti-Robotic Motion:**
   - Hook beat `B1` must be `<= 3.0s` and open an immediate visual curiosity gap.
   - Mix at least **3 distinct styles** per video from: `character-acting`, `editorial-motion`, `sketch-notebook`, `collage-25d`, `spatial-3d`.
   - Avoid repeating the same style on consecutive beats unless changing shot scale with `allow_same_style_reason`.
   - Every visual beat must be authored deterministically in `out/animation/project/scenes.js` importing from `/engine/core/` (`math.js`, `rig2d.js`, `styles.js`, `lighting.js`).
4. **Voiceover (`Charon`, NO `edge-tts` Fallback) & Offline Audio Mix:**
   - Generate voiceover via `python tools/build_voiceover.py --mode animation --project-dir out/animation/project` (`gemini-3.8-flash-tts`, voice `Charon`, automatic multi-key rotation).
   - Never fall back to `edge-tts` or ElevenLabs. When all Gemini API keys hit limit, `build_voiceover.py` sends `[MENUNGGU API KEY BARU]` to Telegram and waits up to 15 minutes for a new `AIza...` key or `lanjut` command to resume automatically. If wait times out (`exit code 42`), preserve `beats.json` and `animation_episode.json` and pause for the user's new key.
   - Mix offline DSP SFX + local studio `zr_engine/public/audio/bgm.mp3` with `--no-yt` so cloud runs never fail on YouTube blocks.
5. **Auto-Thumbnail (`AutoAnimationThumbnail` in `zr_engine/src/animation/`):**
   - Theme: `@zamallrock` Violet (`#060714`, `#C084FC`, `#8B5CF6`, `#22D3EE`, `#FBBF24`, `#F8FAFC`).
   - Default config in `animation_episode.json`:
     - `variant: "character"` (2D character wearing `ZR` hoodie)
     - `mood`: `"surprised"` | `"point"` | `"think"` | `"eureka"`
     - `kicker`: short category label
     - `headline`: punchy 3 to 5 words
     - `highlight_words`: 1 to 2 focal words from `headline`
   - Optional variants supported by `AutoAnimationThumbnail`: `"hero-frame"` (`hero_image`) and `"icon-scene"` (`icon`: `"brain" | "clock" | "rocket" | "target" | "money" | "bulb"`).
6. **Zero-Error Self-Healing & Telegram Policy:**
   - Never send technical error alerts (dependencies, audit, `scenes.js`, audio mix, render, thumbnail, QC, or publish) to Telegram. Fix the root cause and re-run until every gate passes with 0 errors.
   - Telegram only receives the final success report + thumbnail photo from `tools/publish_all.py`, or the `[MENUNGGU API KEY BARU]` wait alert from `tools/build_voiceover.py`.

## Production Workflow

1. **Scaffold fresh workspace:**
   ```bash
   rm -rf out/animation/project && python ".agents/skills/kinetic-story-director/scripts/init_project.py" "out/animation/project" --template auto --ratio 9:16
   ```
2. **Write `out/animation/project/beats.json` and `zr_engine/public/data/animation_episode.json`** (`date`, `pillar`, `topic`, `hook_badge`, `thumbnail`, `captions` for YouTube Shorts, TikTok, Instagram Reels, Facebook Reels).
3. **Generate Gemini TTS Charon voiceover & word timestamps:**
   ```bash
   python tools/build_voiceover.py --mode animation --project-dir out/animation/project
   ```
4. **Lock timeline & pass anti-robotic audit (must be 100% PASSED):**
   ```bash
   python ".agents/skills/kinetic-story-director/scripts/plan_and_audit.py" "out/animation/project" --auto-replan
   ```
5. **Author `out/animation/project/scenes.js` and mix offline audio:**
   ```bash
   python ".agents/skills/kinetic-story-director/scripts/sfx_studio.py" "out/animation/project" --no-yt
   ```
6. **Inspect QA stills & motion grid before full render:**
   ```bash
   python ".agents/skills/kinetic-story-director/scripts/render_video.py" "out/animation/project" --mode stills
   python ".agents/skills/kinetic-story-director/scripts/render_video.py" "out/animation/project" --mode motion-grid
   ```
   Inspect `out/animation/project/out/storyboard.jpg` and `motion_grid.jpg`. Fix any overlap, clipped text, safe-zone intrusion (`y >= 1420px`), or JS issue before full render.
7. **Render MP4, Auto-Thumbnail, Quality Gate & Publish:**
   ```bash
   python ".agents/skills/kinetic-story-director/scripts/render_video.py" "out/animation/project" --mode render --output-name final
   cp out/animation/project/out/final.mp4 out/animation/final.mp4
   ```
   Write `{"episode": <animation_episode.json>}` to `out/animation/remotion_props.json`, then from `zr_engine/`:
   ```bash
   npx remotion still AutoAnimationThumbnail ../out/animation/thumbnail.jpg --image-format=jpeg --jpeg-quality=92 --props=../out/animation/remotion_props.json
   ```
   Verify `out/animation/thumbnail.jpg`, then run:
   ```bash
   python tools/quality_gate.py --mode animation
   python tools/publish_all.py --mode animation
   ```
