# ZR Animation Failure Log

Format: **Symptom -> Cause -> Fix**. Record every layout, sync, audio, or render failure found during QA so it does not repeat.

## Rendering & Environment
- **`words.json` fails to load with `SyntaxError: Unexpected end of JSON input` in `studio.html`.** -> Android FUSE cache can report `os.stat(words.json).st_size == 0` right after `Path.write_text()`, causing Python `SimpleHTTPRequestHandler` to send `Content-Length: 0`. -> Always write `words.json` atomically to `words.json.tmp` and call `os.replace()` (`tools/build_voiceover.py`).
- **Remotion `tsc` or `zr-remotion still` fails with `MODULE_NOT_FOUND` on Android.** -> `/storage/emulated/0/` is mounted `noexec`, so `zr_engine/` has no `node_modules/` symlink. -> Copy `zr_engine/` into `$PREFIX/tmp/`, symlink `$PREFIX/opt/remotion-engine/node_modules`, run `tsc`/render there, then delete the sandbox.
- **Fonts render as fallback system fonts on frame 0.** -> Canvas drew before web fonts loaded. -> Keep `await document.fonts.ready` in `studio.html` before setting `window.__STUDIO_READY = true`.
- **Colors look washed out or shifted on mobile players.** -> Canvas RGB defaults to full range without BT.709 tags. -> Encode with `-pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709`.

## Characters, Lip-Sync & Safe-Zone
- **One arm disappears completely on all poses (`armR` missing when `yaw >= 0`, `armL` missing when `yaw < 0`).** -> Duplicate `if (farArmFirst)` branch in `drawCharacter()` drew the far arm twice instead of drawing the opposite arm in the near-arm pass. -> Draw the opposite shoulder/arm in the near-arm pass (`nearSh = farArmFirst ? g.shR : g.shL`), add the Node two-arm regression test covering `yaw = +0.35, 0, -0.35` in `tests/test_pipeline.py`, and run full 12-pose sheet visual QC before reporting.
- **Bright rim highlight arc floats outside the chin during squash/stretch.** -> Head rim used an unclipped `ctx.arc(..., hrx - 2 * scale)` even though the head is an ellipse (`hrx != hry`). -> Clip to the head ellipse before drawing cel-shade cheek shadow and draw the rim highlight with `ctx.ellipse(..., hrx - 2.4 * scale, hry - 2.4 * scale, ...)`.
- **Symmetric raised arms cross across the wrong side of the torso.** -> In `solveFK2Bone`, `a = 0` points straight down; negative angles swing right (`+x`) and positive angles swing left (`-x`). -> Use opposite signs for symmetric raised poses (for example `armL: { a: +122, b: +38 }`, `armR: { a: -122, b: -38 }`).
- **Mouth chatters frantically every single frame during voiceover.** -> Raw per-frame amplitude flips shape on 1-frame transients. -> Use `WordClock.getMouthLevel(frame)` (`buildMouthTrack` with 3 levels `0|1|2` and `minHold = 2` frames) and draw strictly one mouth shape per frame.
- **Chest `ZR` logo looks pasted or floating on the hoodie.** -> An unrotated rounded badge box stays flat when the torso leans or turns. -> Render a clipped tonal `ZR` screen-print inside the torso clip path rotated by `torsoAngle` and foreshortened by `yaw`/`sx`.
- **Closing beat character or props collide with the outro CTA card.** -> `drawOutroOverlay()` occupies `y = 1126..1354` on `1080x1920` (above captions at `bottom: 396px` and watermark at `bottom: 330px`). -> Keep `is_outro: true` focal characters and props strictly above `y = 1090px`.
- **Character slides partially off-screen or behind platform UI.** -> Unbounded pose tweens ignore safe margins. -> Wrap coordinates with `clampCharacterPosition()` and keep corner hosts at `widthFrac <= 0.26` and `bottomY <= 1380px` inside the `zr-motion`-aligned safe-zone (`top: 215px`, `left: 64px`, `right: 88px`, `bottom: 540px`).

## Motion & Style Consistency
- **Boil-line hand-drawn strokes look like a buggy glitch.** -> Re-seeding rough jitter on every 30 fps frame produces harsh flicker. -> Quantize the boil seed to 8 fps (`Math.floor(tSec * 8)`) as in `drawBoilLineBackdrop()` / `drawBoilShape()`.
- **Multi-second beat feels like a dead slideshow.** -> Entrance finishes after ~1s and nothing else changes. -> Enforce `sub_events >= max(1, floor(dur / 2.0))` for beats `> 2.4s`, keep breathing idle + blink running, and shift camera or comic FX every 1.0-1.5s.
- **Caption phrase bleeds onto the start of the next phrase.** -> Fixed trailing padding (`+0.14s`) overlapped the next chunk. -> Clamp `cEnd` against `nextChunk[0].start - 0.02` in `WordClock.getCaptionPhrase()`.

## Audio
- **AAC true peak exceeds `-1.0 dBTP` even though `loudnorm` targeted `-1.0`.** -> Lossy AAC encoding can overshoot inter-sample peaks near 0 dBTP. -> Normalize with `loudnorm=I=-14:TP=-1.5:LRA=7` in `sfx_studio.py` and verify the final encoded MP4 stays `<= -1.0 dBTP` in `tools/quality_gate.py`.
- **Audio cuts off before the outro card finishes.** -> `master_audio.wav` stopped at `voice.wav` duration instead of `timeline.duration_sec`. -> Pad voice stem to `target_len` (including `outro_tail_sec`) and apply a gentle BGM swell/fade across the tail.
