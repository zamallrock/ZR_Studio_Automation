---
name: zr-animation
description: >-
  Self-contained ZR Animation studio skill for @zamallrock 9:16 multi-style 2D
  animated explainer videos. Bundles the Canvas2D engine (2-bone IK character
  acting, editorial motion, sketch notebook, 2.5D collage, spatial 3D), visual
  QA scripts, safe-zone dark pill captions and glass watermark, Gemini 3.8 Flash
  TTS Charon voiceover (no edge-tts), offline DSP SFX + local BGM, and
  AutoAnimationThumbnail (character hoodie ZR). Use whenever creating,
  scripting, voicing, rendering, or auditing a video in content/animation/.
---

# ZR Animation

Self-contained multi-style 2D animation studio skill for `content/animation/` inside `ZR_Studio_Automation`. All engine modules (`engine/`), scripts (`scripts/`), starter templates (`templates/`), and reference guides (`references/`) live inside `.agents/skills/zr-animation/`. Shared watermark, fonts, and BGM are served directly from `zr_engine/public/`.

## Track Boundaries & References

- Work strictly inside `content/animation/`, `out/animation/project/`, `zr_engine/public/data/animation_episode.json`, and `zr_engine/src/animation/`. Never touch `content/motion/`, `zr_engine/src/motion/`, or `RobotZR`.
- Always pair with `zr-prime` (`.agents/skills/zr-copywriting/SKILL.md` for verifiable facts, zero fabricated stats, zero em dashes, and natural Indonesian storytelling; `.agents/skills/zr-ui-polish/SKILL.md` and `.agents/skills/zr-svg-polish/SKILL.md` for contrast and vector visual QA) and pass `--mode animation` to scripts in `tools/`.
- Reference guides inside `./references/`:
  - [viral-story-formulas.md](./references/viral-story-formulas.md): hook structures and narrative pacing
  - [anti-robotic-laws.md](./references/anti-robotic-laws.md): physics timing and motion laws
  - [acting-dictionary.md](./references/acting-dictionary.md): 2-bone IK pose recipes and expression swaps
  - [multi-style-grammar.md](./references/multi-style-grammar.md) & [style-recipes.md](./references/style-recipes.md): 5-style choreography and transitions
  - [qa-checklist.md](./references/qa-checklist.md): storyboard and motion-flipbook visual QA criteria
  - [failure-log.md](./references/failure-log.md): Symptom -> Cause -> Fix log for recurring render, lip-sync, layout, and audio issues

## Core Standards (Always Enforce)

1. **Format & `@zamallrock` 9:16 Safe-Zone:**
   - Vertical `9:16` (`1080x1920`, `30 fps`, uniform with `zr-motion`).
   - Centered safe-zone stage aligned with `zr-motion` (`CameraRig.getSafeZone()` / `ZR_PORTRAIT_SAFE_ZONE`): `top: 215px`, `bottom: 540px` (`y: 215..1380`), `left: 64px`, `right: 88px` (`x: 64..992`), active stage `928x1165`. Keep all visual focal subjects, characters, diagrams, and callouts inside this zone so nothing overlaps the `@zamallrock` dark glass caption pill (`rgba(10, 6, 22, 0.88)`, active word `#C084FC` with `#070510` bold text at `bottom: 396px`, `maxWidth: 920px`) or watermark (`badge-zamallrock-glass.png`, `width: 210px`, `bottom: 330px`) rendered by `engine/studio.html`.
2. **Narrative, Facts & Multi-Style Arc:**
   - Read `content/animation/history.json` first so today's topic never repeats.
   - Casual warm Indonesian storyteller tone ("kamu", "coba lihat", "padahal", "biar nggak", "simpan dulu"), 80 to 120 words, target duration `28-42s` (strictly `15-57.5s`).
   - Hook beat `B1` must be `6-10` punchy Indonesian words (target `<= 3.5s`, hard limit `4.2s`, zero cliches) and open an immediate visual curiosity gap. Pass `python3 tools/quality_gate.py --mode animation --copy-only` before voiceover so `youtube_title`, `thumbnail.headline` (`2-4` non-repeating words), and `B1` hook return `"ok": true`. `plan_and_audit.py` + `sfx_studio.py` automatically inject studio `hook-impact.mp3` at `t=0` and `outro-stinger.mp3` on the final outro beat.
   - **Voice-Synced Topic Outro & 4-Style CTA Rotation:** Set `"outro_tail_sec": 0.85` in `beats.json`. Mark the closing beat with `"is_outro": true` and `"outro": { "cta_style": "...", "kicker": "...", "headline": "...", "cta_pills": [...] }`, rotating `cta_style` across `"save_follow"`, `"comment_trigger"`, `"share_friend"`, and `"next_episode"` (never repeat the previous entry in `content/animation/history.json`). Tailor both the spoken 7-11 word CTA line and card copy to today's topic; `studio.html` renders `drawOutroOverlay()` cleanly above captions & watermark. Record `cta_style` in `animation_episode.json`.
   - **ZR Cartoon Storytelling Standard (Default Character-First & Single-Look Consistency):** For daily story episodes, prefer `template_id: "zr-cartoon"` (`single_look: true`, `CHARACTER_LOOKS.zr_hoodie`, bold `ink-toon` outlines, clipped tonal `ZR` chest print) and keep the cartoon character acting across **`>= 70%`** of video duration instead of turning into static flowcharts or unrelated 3D blocks. Optional cohesive single-look presets (`single_look: true`): `"boil-line"` (8 fps quantized notebook wobble), `"cut-paper"` (matte scissor-cut cards with hard directional shadow), and `"tool-reel-host"` (numbered shadow cards, top progress bar, corner host). Keep one consistent look across the whole episode while varying `shot_size` (`medium`, `close_up`, `wide`, `macro_insert`) and using `drawComicPanelCutaway` inside the cartoon world. Enforce anti-dead-screen pacing: a new visual action, pose swap, prop trigger, or comic FX every `1.0-1.5s` (`sub_events >= floor(dur / 2.0)` for beats `> 2.4s`). Non-cartoon multi-style templates (`editorial-explainer`, `blueprint-breakdown`, `kinetic-3d-hook`, `documentary-film`) still blend at least 3 distinct styles.
3. **Character Acting 2D, Keyframe Track, Lip-Sync & Corner Host (`engine/core/rig2d.js`, `sync.js`, `props.js`):**
   - Keep feet grounded on the floor plane (`stage.horizonY + offset`) via 2-bone IK and bound coordinates via `clampCharacterPosition()`; on the closing `is_outro: true` beat, keep the character & props strictly above **`y = 1090px`** so nothing collides with `drawOutroOverlay()` (`y ~ 1126..1354`).
   - Wind up before peaks (`anticipateAndGo()`), drive multi-keyframe acting via `samplePoseTrack(keys, localT)` or `blendPose()`, and pass `mouthLevel: wordState.mouthLevel` (from `WordClock` / `buildMouthTrack()` 3-level smoothed lip-sync, minimum 2-frame hold, strictly one mouth per frame) plus `tSec: globalT` for deterministic breathing idle and blink-masked expression swaps (`faceAt(localT, [...])`, including `zoned_out`, `panicked`, `relieved`, `laugh`).
   - When presenting numbered cards or lists, use `drawHostCorner()` (`widthFrac: 0.18..0.26`, default `0.23`, `bottomY <= 1380px`, `marginLeft: 64px`, `marginRight: 88px`, 40 px ease-out slide entrance, glances toward main content, max 1 reaction/sentence, non-repeating reaction chip).
   - Use furnished room stages (`drawRoomStage(..., { furnished: true })`, `drawBedProp`, `drawBookshelfProp`), single-look helpers (`drawBoilLineBackdrop`, `drawBoilShape`, `drawCutPaperBackdrop`, `drawCutPaperCard`, `drawToolReelStage`, `drawNumberedToolCard`), and expressive comic/vector FX (`drawComicBurst`, `drawSweatDrop`, `drawSpeedLines`, `drawNotifFlood`, `drawCartoonBrain`, `drawWallClockProp`, `drawComicPanelCutaway`, `drawExclamationPop`, `drawConfettiBurst`, `drawImpactSparks`). Attach handheld props to solved joints (`rig.armR.end` / `rig.armL.end` or `pose.handRTarget`), and pass `scrollT` to `drawPhoneProp` for live scrolling screens.
4. **Multi-Style Motion Graphics (`engine/core/styles.js`, `transitions.js`):**
   - `editorial-motion`: `drawEditorialBackdrop()`, `drawDocumentaryStage()`, `drawAnimatedSplineChart()`, `drawHighlightedHeadline()` (1 to 4 words max).
   - `sketch-notebook`: `drawNotebookBackdrop()`, `drawSketchNode()`, `drawRoughArrow()`, `drawRoughEllipse()` staggered sequentially with `pencil` SFX.
   - `collage-25d`: `drawCollageBackdrop()`, `drawTornPaperCard()` with layered parallax (`camRig.applyParallax`).
   - `spatial-3d`: `drawBox3D()` + `project3D()` depth-sorted stacks without WebGL instability.
   - Match-cut transitions: `paper_tear` into sketch/collage, `shutter_split` into editorial, `zoom_through` into spatial-3d, `whip_pan` or `iris_wipe` into character-acting.
5. **Voiceover (`Charon`, NO `edge-tts`) & Offline Audio Mix:**
   - Generate voiceover via `python tools/build_voiceover.py --mode animation --project-dir out/animation/project` (`gemini-3.8-flash-tts`, voice `Charon`, automatic multi-key rotation).
   - Never fall back to `edge-tts` or ElevenLabs. When all Gemini API keys hit limit, `build_voiceover.py` sends `[MENUNGGU API KEY BARU]` to Telegram and waits up to 15 minutes for a new `AIza...` key or `lanjut` command to resume automatically; on timeout (`exit code 42`), keep `beats.json` and `animation_episode.json` intact and pause for a new key.
   - Mix offline DSP SFX + local `zr_engine/public/audio/bgm.mp3` (`-14 LUFS`, `TP=-1.5` headroom) with `--no-yt`. `tools/quality_gate.py` checks final MP4 true peak `<= -1.0 dBTP` and appends failures to `out/animation/failure_log.jsonl`.
6. **Auto-Thumbnail (`AutoAnimationThumbnail` in `zr_engine/src/animation/`):**
   - Theme: `@zamallrock` Violet (`#060714`, `#C084FC`, `#8B5CF6`, `#22D3EE`, `#FBBF24`, `#F8FAFC`).
   - Default config in `animation_episode.json`: `variant: "character"` (2D character wearing `ZR` hoodie), `mood` (`"surprised" | "point" | "think" | "eureka"`), `kicker`, `headline` (3 to 5 words), `highlight_words` (1 to 2 words). Optional variants: `"hero-frame"` (`hero_image`) and `"icon-scene"` (`icon`: `"brain" | "clock" | "rocket" | "target" | "money" | "bulb"`).
7. **Zero-Error Self-Healing & Telegram Policy:**
   - Never send technical error alerts to Telegram. Diagnose root causes, fix, and re-run until every gate passes with 0 errors.
   - Telegram only receives the final success report + thumbnail photo from `tools/publish_all.py`, or `[MENUNGGU API KEY BARU]` from `tools/build_voiceover.py`.

## Production Workflow

1. **Scaffold fresh 9:16 workspace:**
   ```bash
   rm -rf out/animation/project && python ".agents/skills/zr-animation/scripts/init_project.py" "out/animation/project" --template auto --ratio 9:16
   ```
2. **Write `out/animation/project/beats.json` and `zr_engine/public/data/animation_episode.json`** (`date`, `pillar`, `topic`, `hook_badge`, `thumbnail`, and `captions` for YouTube Shorts, TikTok, Instagram Reels, Facebook Reels).
3. **Synthesize Gemini 3.8 Flash TTS (`Charon`) voiceover & word timestamps:**
   ```bash
   python tools/build_voiceover.py --mode animation --project-dir out/animation/project
   ```
4. **Lock timeline & pass anti-robotic audit (must be 100% PASSED):**
   ```bash
   python ".agents/skills/zr-animation/scripts/plan_and_audit.py" "out/animation/project" --auto-replan
   ```
5. **Author deterministic `out/animation/project/scenes.js` and mix offline audio:**
   ```bash
   python ".agents/skills/zr-animation/scripts/sfx_studio.py" "out/animation/project" --no-yt
   ```
6. **Two-Gate Visual QA before full render (inspect real images via `read_file`):**
   ```bash
   python ".agents/skills/zr-animation/scripts/render_video.py" "out/animation/project" --mode stills
   python ".agents/skills/zr-animation/scripts/render_video.py" "out/animation/project" --mode motion-grid
   ```
   Inspect `out/animation/project/out/storyboard.jpg` (plus shots in `out/board/`) and `out/animation/project/out/motion_grid.jpg` against [references/qa-checklist.md](./references/qa-checklist.md). Verify readability, grounded feet/shadows, safe-zone clearance (`x: 64..992`, `y: 215..1380`, and `y < 1090px` on `is_outro: true`), and zero JS errors before continuing.
7. **Full MP4 render, Auto-Thumbnail, Quality Gate & Publish:**
   ```bash
   python ".agents/skills/zr-animation/scripts/render_video.py" "out/animation/project" --mode render --output-name final
   cp out/animation/project/out/final.mp4 out/animation/final.mp4
   ```
   Verify `out/animation/project/out/render_qa.json` (`"passed": true`, `"freezes": []`, `"blacks": []`, `"has_audio": true`).
   Save `{"episode": <animation_episode.json>}` to `out/animation/remotion_props.json`, then from `zr_engine/`:
   ```bash
   npx remotion still AutoAnimationThumbnail ../out/animation/thumbnail.jpg --image-format=jpeg --jpeg-quality=92 --props=../out/animation/remotion_props.json
   ```
   Inspect `out/animation/thumbnail.jpg`, then run:
   ```bash
   python tools/quality_gate.py --mode animation
   python tools/publish_all.py --mode animation
   ```
