---
name: zr-cartoon
description: Production playbook for @zamallrock's daily Thick-Ink 2D Cartoon Explainer vertical 9:16 videos (Remotion 4.0) starring Host ZR (solo intro first), Zaki, Rama, and Dino, with Gemini TTS Charon (strict no edge-tts), SmoothCartoonCam anti-glitch rendering, and unified Violet AutoCartoonThumbnail featuring Host Chibi ZR.
---

# ZR Cartoon Studio (`@zamallrock`)

Build daily 9:16 (`1080x1920`, `30 fps`) Thick-Ink 2D Cartoon Explainer short videos covering money psychology, marketing tricks, cognitive biases, digital habits, and real-world comparisons inside ZR Studio Automation (`content/cartoon/`).

## Non-Negotiable Production Rules

1. **Cast and no-robot boundary:**
   - Use only the official 2D Thick-Ink Chibi cast in `references/cast-bible.md`:
     - `ZR` (Storyteller and Host: Violet-Cyan hoodie, `ZR` chest badge, thin glasses, headset, mic).
     - `ZAKI` (logical planner: green shirt, brown vest, neat hair).
     - `RAMA` (curious friend: blue shirt, yellow vest, curly hair).
     - `DINO` (impulsive spender: white shirt, red vest, spiky hair).
   - Never include Robot ZR in cartoon videos or cartoon thumbnails. Robot ZR belongs exclusively to `content/motion/` (`zr-motion`).

2. **Mandatory 4-beat structure (`remotion-app/public/data/cartoon_episode.json`):**
   - Beat 1 (`beat1_intro`, ZR solo): Open with Host `ZR` alone at center stage inside `CafeStudioBackdrop` with a short wooden topic signboard and comic speech bubble hooking the viewer in 3 to 5 seconds. Do not place other characters in Beat 1.
   - Beat 2 (`beat2_comparison`, trio enters + 2-column whiteboard): Show `Dino`, `Zaki`, and `Rama` reacting in front of `DynamicComparisonBoard` comparing two contrasting scenarios (3 concise rows, bottom summary, highlight badge).
   - Beat 3 (`beat3_fact`, corkboard fact world): Present the underlying psychology or economics concept (`DynamicCorkboardFact`) with 3 pinned cards, red dashed connector string, real verifiable source citation, and clear visual split card (`A ≠ B`). Never invent fake statistics or citations.
   - Beat 4 (`beat4_finale`, ZR + side cast CTA): Return to `CafeStudioBackdrop` with `ZR` at center flanked by 2 laughing cast members and a concrete takeaway CTA ("Simpan dulu biar...").

3. **Daily 5-pillar rotation:**
   - Read `references/story-pillars.md` and `content/cartoon/history.json` before picking a topic. Never repeat a previous topic and rotate across the 5 pillars (`psikologi-uang`, `trik-marketing`, `psikologi-otak`, `teknologi-hidup`, `fakta-perbandingan`) so consecutive days vary.

4. **Strict voiceover engine (`Charon`, no `edge-tts`):**
   - Run `python tools/build_voiceover.py --mode cartoon` (invokes `.agents/skills/zr-cartoon/scripts/make_voiceover.py` with Gemini 2.5 Flash Preview TTS `Charon` and multi-key rotation).
   - Never fall back to `edge-tts`. On exit code `42`, stop immediately.
   - Tone: casual Indonesian storyteller talking to a friend (*"kamu"*, *"coba lihat"*, *"padahal"*, *"biar nggak"*, *"simpan dulu"*), 75 to 125 words (26 to 46 seconds, strictly within 15 to 57.5 seconds).

5. **Anti-glitch 2D camera and 9:16 safe-zone:**
   - Wrap every beat in `SmoothCartoonCam` (pure 2D `translate3d` and `scale` only, no CSS `filter: blur()`, no 3D `perspective` or `rotateY` on full-screen SVGs).
   - Keep `OVERLAP = 12` frames between `<Sequence>` beats so there are 0 black frames.
   - Keep `@zamallrock` dark pill captions (`SceneCaptions.tsx`) at `bottom: 396px` and `badge-zamallrock-glass.png` (`width: 180px`) at `bottom: 330px`. Keep characters and nametags above `y = 1480px`.

6. **Unified Violet cartoon thumbnail (`AutoCartoonThumbnail`):**
   - Render `AutoCartoonThumbnail` with Hero Host Chibi `ZR` (pick a matching mood: `"shocked" | "wink" | "laugh" | "smug" | "thinking" | "happy"` and pose `"handsUp" | "pointUp" | "holdMic" | "idle"`), short 3 to 5 word headline, 1 to 2 `#C084FC` highlight keywords, `#060714` + Violet `#8B5CF6`/`#C084FC` brand identity, and `@zamallrock` glass pill.
