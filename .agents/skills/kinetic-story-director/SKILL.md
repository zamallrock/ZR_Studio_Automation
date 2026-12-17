---
name: kinetic-story-director
description: >-
  Direct and render humanlike, non-robotic animated explainer videos in a dynamic
  multi-style timeline (mixing 2D articulated character acting, editorial motion
  graphics, hand-drawn sketch/notebook diagrams, 2.5D parallax cutouts, and spatial
  3D) synced to Gemini TTS Charon word timestamps inside ZR Studio Automation (`content/animation/`).
---

# Kinetic Story Director (ZR Studio Automation)

Orchestrate a multi-style Canvas2D animation pipeline (`engine/`) + FFmpeg + **Gemini 3.8 Flash TTS (`Charon`)** multi-key voiceover for `@zamallrock` vertical 9:16 videos (`1080x1920`, `30 fps`). Never lock a full video into one static style or linear keyframe loops.

## Companion Skills (Activate Together)

- `zr-animation`: parent studio standard for `@zamallrock` 9:16 safe-zone, `AutoAnimationThumbnail`, zero-error loop, and track isolation.
- `character-acting-2d`: 2-bone IK grounded poses, anticipation/overshoot/settle, squash-and-stretch, and acting dictionary.
- `multi-style-motion-gfx`: multi-style transitions, typography, polaroid/collage, rough sketch, and 3D camera grammar.
- `visual-motion-critic`: visual QA checklist for storyboard stills and motion-grid inspection.
- `antislop` + `antislop-copywriting`: honest facts, zero fake stats, zero em dashes, crisp human Indonesian narration.

## Production Workflow (`content/animation/`)

### 1. Check History and Scaffold Project
- Read `content/animation/history.json` so today's topic never repeats.
- Scaffold a fresh workspace inside `out/animation/project`:
  ```bash
  python ".agents/skills/kinetic-story-director/scripts/init_project.py" "out/animation/project" --template auto --ratio 9:16
  ```

### 2. Retention Script and Multi-Style Beat Plan (`beats.json`)
Write `out/animation/project/beats.json` with dynamic multi-style switching:
- Hook (`B1`): `<= 3.0s`, opens a concrete visual and narrative curiosity gap immediately.
- Style diversity: use at least 3 distinct styles (`character-acting`, `editorial-motion`, `sketch-notebook`, `collage-25d`, `spatial-3d`) across any video `>= 12s`. Avoid repeating the same style on consecutive beats unless changing shot scale with `allow_same_style_reason`.
- Keep all visual focal points above the `@zamallrock` 9:16 safe-zone (`y < 1420px`) because `studio.html` renders the `@zamallrock` dark pill caption at `bottom: 396px` and glass watermark at `bottom: 330px`.
- Tone: warm casual Indonesian storyteller ("kamu", "coba lihat", "padahal", "biar nggak", "simpan dulu"), 75 to 130 words (target 24 to 48 seconds, strictly within 15 to 57.5 seconds).

### 3. Voiceover Synthesis (Strict Gemini TTS Charon, No ElevenLabs, No `edge-tts`)
```bash
python tools/build_voiceover.py --mode animation --project-dir out/animation/project
```
Generates `out/animation/project/voice.wav` (48 kHz mono) and `out/animation/project/words.json` using multi-key Gemini 3.8 Flash TTS `Charon`. When all keys hit limit, `build_voiceover.py` alerts Telegram and waits up to 15 minutes for a new key (`AIza...`) or `lanjut` to resume; on timeout (`exit code 42`), keep progress intact and pause for a new key.

### 4. Timeline Lock and Anti-Robotic Audit Gate
```bash
python ".agents/skills/kinetic-story-director/scripts/plan_and_audit.py" "out/animation/project" --auto-replan
```
Anchors beat cuts 2 frames before cue words and verifies style diversity, sub-events, and novelty.

### 5. Author Multi-Style `scenes.js` and Offline Sound Mix
Write `out/animation/project/scenes.js` importing deterministic primitives from `/engine/core/` (`math.js`, `rig2d.js`, `styles.js`, `lighting.js`).
Then mix offline DSP SFX + local studio `bgm.mp3` (`-14 LUFS`, no YouTube `yt-dlp` dependency):
```bash
python ".agents/skills/kinetic-story-director/scripts/sfx_studio.py" "out/animation/project" --no-yt
```

### 6. Visual QA Gates, Full Render, and Auto-Thumbnail
1. Storyboard stills:
   ```bash
   python ".agents/skills/kinetic-story-director/scripts/render_video.py" "out/animation/project" --mode stills
   ```
   Inspect `out/animation/project/out/storyboard.jpg` via `read_file`.
2. Motion grid:
   ```bash
   python ".agents/skills/kinetic-story-director/scripts/render_video.py" "out/animation/project" --mode motion-grid
   ```
   Inspect `out/animation/project/out/motion_grid.jpg` via `read_file`.
3. Full 9:16 MP4 render (uses Playwright on Linux cloud, auto-falls back to local Chrome CDP on Android):
   ```bash
   python ".agents/skills/kinetic-story-director/scripts/render_video.py" "out/animation/project" --mode render --output-name final
   ```
   Copy `out/animation/project/out/final.mp4` to `out/animation/final.mp4` and render `AutoAnimationThumbnail` to `out/animation/thumbnail.jpg`.
