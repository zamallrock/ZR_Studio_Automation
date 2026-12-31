# Viral Story & Comprehension Formulas

High views come from **clarity + emotional tension + zero filler**. Every spoken sentence must earn a fresh visual state.

## 1. The Curiosity-Loop Spine (15–60s Shorts & Explainers)

1. **Hook (`0–2.8s`):** Open an immediate visual + cognitive question. Never say "In this video we will talk about..." or draw a slow title slide. Start mid-consequence or mid-contradiction.
2. **Relatable Anchor (`~3–7s`):** Ground the viewer in a human moment or concrete everyday object (`character-acting` or `collage-25d`).
3. **The Mechanism ("Wait, why?") (`~7–18s`):** Pull back the curtain (`sketch-notebook` diagram or `editorial-motion` data). Show cause -> effect visually, not as bullet points.
4. **Escalation / Twist (`~18–35s`):** Raise the stakes or flip the assumption (`spatial-3d` scale or `collage-25d` shock).
5. **Clean Payoff & Topic-Specific Voice-Synced CTA (`final 3–5s` + `0.85s` tail):** Close the loop with an unmistakable visual resolution, 1 natural 7-11 word spoken CTA tailored to today's topic, and the animated `drawOutroOverlay()` card (`is_outro: true`, `outro: { cta_style, kicker, headline, cta_pills }`) rotating across `"save_follow"`, `"comment_trigger"`, `"share_friend"`, and `"next_episode"`. Never use a slow filler *"thanks for watching"* slide.

## 2. Understandability Rules

- **One Idea Per Beat:** If a beat tries to explain three things, split it into three beats or add timed `sub_events`.
- **Visual Metaphor Over Literal Reading:** Don't put the spoken sentence as giant paragraph text on screen. Show the *concept* happening (a phone draining battery juice into an hourglass, a tower of 3D blocks tipping over) and reinforce with 1–3 crisp keyword labels or numbers.
- **Mobile-First Readability (`9:16`):** Keep primary focal subjects inside the `zr-motion`-aligned safe-zone stage (`top >= 215px`, `bottom <= 1380px`, `left >= 64px`, `right <= 992px` at `1080x1920`, active stage `928x1165`) so TikTok/Reels/Shorts UI icons, captions (`bottom: 396px`), and watermark (`bottom: 330px`) never cover crucial acting or labels.
