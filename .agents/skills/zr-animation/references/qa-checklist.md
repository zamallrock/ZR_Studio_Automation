# Visual & Motion QA Checklist

Reject and fix the affected beat immediately if ANY item fails:

## Storyboard Checks (`out/storyboard.jpg` + `out/board/*.png`)
- [ ] **One-second read:** At mobile thumbnail scale, the visual metaphor of each beat is unmistakable without needing to read tiny text.
- [ ] **Style consistency / variety:** For `single_look: true` presets (`zr-cartoon`, `boil-line`, `cut-paper`, `tool-reel-host`), maintain 1 cohesive visual look across all beats while varying `shot_size` and camera moves (no adjacent duplicate `(shot_size, camera.move)`). For multi-style presets, adjacent beats visibly shift visual register (`character-acting`, `sketch-notebook`, `editorial-motion`, `collage-25d`, `spatial-3d`) while sharing the unified palette.
- [ ] **Safe zones clear:** For `9:16`, focal graphics and acting stay inside the `zr-motion`-aligned safe-zone stage (`top: 215px`, `bottom: 540px` -> `y <= 1380px`, `left: 64px`, `right: 88px` -> `x: 64..992`; active stage `928x1165`, and `y <= 1090px` on closing `is_outro: true` beats) above captions (`bottom: 396px`) and watermark (`bottom: 330px`).
- [ ] **No floating anatomy/props:** Standing characters and desks sit on visible floor planes with contact shadows. Props match hand endpoints.
- [ ] **Both arms, hands, and head rim verified:** Every pose and `drawHostCorner` card visibly renders two arms and two hands (no missing/occluded arm behind torso, no crossed wrong-sign limbs, upright `thumbs_up`, no floating rim arc under chin during squash, crisp hair separation on dark rooms).
- [ ] **Contrast & lighting:** Hero subject/face pops above background luminance; no dark limbs disappearing into dark walls.

## Motion Flipbook Checks (`out/motion_grid.jpg`)
- [ ] **Visible change across enter/act/settle:** Early, middle, and late frames of every beat show clear pose, camera, or graphic progression.
- [ ] **Natural anticipation & follow-through:** Action beats do not jump mechanically or stay rigid across consecutive samples.
- [ ] **Clean transitions:** `paper_tear`, `whip_pan`, `shutter_split`, `zoom_through`, and `iris_wipe` frames show intentional masking/streaks with zero blank white/black glitches.

## Technical Export Checks (`out/render_qa.json`)
- [ ] `passed == true`
- [ ] `freezes == []`
- [ ] `blacks == []`
- [ ] `abs(video_duration - audio_duration) <= 0.5s`
