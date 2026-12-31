/**
 * Word-level synchronization bus for Gemini TTS Charon words.json
 * and deterministic beat timeline tracking.
 * Includes 3-level smoothed lip-sync helpers (`buildMouthTrack`, `validateMouthTrack`).
 */

import { clamp } from './math.js';

/**
 * Generate a 3-level smoothed lip-sync mouth track (0 closed, 1 half, 2 open)
 * from word timings, enforcing a minimum frame hold per level to avoid chatter.
 */
export function buildMouthTrack(words, fps = 30, totalSec = 0, minHold = 2) {
  const safeFps = Math.max(1, Number(fps) || 30);
  const list = Array.isArray(words) ? words : [];
  let maxWordEnd = 0;
  for (const w of list) {
    const end = Number(w?.end);
    if (Number.isFinite(end) && end > maxWordEnd) maxWordEnd = end;
  }
  const n = Math.max(1, Math.ceil((totalSec > 0 ? totalSec : (maxWordEnd || 1)) * safeFps));
  const out = new Array(n).fill(0);

  for (const w of list) {
    const start = Number(w?.start);
    const end = Number(w?.end);
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
    const a = Math.max(0, Math.floor(start * safeFps));
    const b = Math.min(n, Math.max(a + 1, Math.ceil(end * safeFps)));
    const len = b - a;
    for (let f = a; f < b; f++) {
      const u = (f - a) / len;
      out[f] = len < 3 ? 1 : (u < 0.25 ? 1 : (u < 0.75 ? 2 : 1));
    }
  }

  const hold = Math.max(1, Math.round(minHold));
  if (hold > 1) {
    for (let pass = 0; pass < 3; pass++) {
      let changed = 0;
      let i = 0;
      while (i < n) {
        let j = i;
        while (j < n && out[j] === out[i]) j++;
        if (j - i < hold) {
          if (i > 0) {
            for (let k = i; k < j; k++) out[k] = out[i - 1];
            changed++;
          } else if (j < n) {
            for (let k = i; k < j; k++) out[k] = out[j];
            changed++;
          }
        }
        i = j;
      }
      if (changed === 0) break;
    }
  }
  return out;
}

/** Validate a 3-level mouth track; returns empty array when all rules pass. */
export function validateMouthTrack(levels, minHold = 2) {
  const bad = [];
  if (!Array.isArray(levels)) return [{ frame: 0, why: 'levels is not an array' }];
  levels.forEach((l, f) => {
    if (l !== 0 && l !== 1 && l !== 2) {
      bad.push({ frame: f, why: `level ${l} is not 0, 1, or 2` });
    }
  });
  let i = 0;
  while (i < levels.length) {
    let j = i;
    while (j < levels.length && levels[j] === levels[i]) j++;
    if (j - i < minHold && i > 0 && j < levels.length) {
      bad.push({ frame: i, why: `level held ${j - i} frame(s), minimum is ${minHold}` });
    }
    i = j;
  }
  return bad;
}

export class WordClock {
  constructor(timeline, wordsData) {
    this.timeline = timeline;
    this.fps = timeline.fps || 30;
    this.words = Array.isArray(wordsData) ? wordsData : (wordsData?.words || []);
    this.beats = timeline.beats || [];
    const totalSec = Number(timeline?.duration_sec) || ((Number(timeline?.total_frames) || 1) / this.fps);
    this.mouthLevels = buildMouthTrack(this.words, this.fps, totalSec, 2);
  }

  /** Smoothed 3-level mouth openness (0 closed, 1 half, 2 open) at global frame. */
  getMouthLevel(globalFrame) {
    if (!this.mouthLevels.length) return 0;
    const idx = clamp(Math.round(globalFrame), 0, this.mouthLevels.length - 1);
    return this.mouthLevels[idx] ?? 0;
  }

  frameToSec(frame) {
    return frame / this.fps;
  }

  secToFrame(sec) {
    return Math.round(sec * this.fps);
  }

  /** Active beat object and local clock `localT` (sec) & `localFrame` at `globalFrame`. */
  getBeatAt(globalFrame) {
    const t = this.frameToSec(globalFrame);
    for (let i = 0; i < this.beats.length; i++) {
      const b = this.beats[i];
      if (globalFrame >= b.start_frame && globalFrame < b.end_frame) {
        return {
          index: i,
          beat: b,
          nextBeat: this.beats[i + 1] || null,
          prevBeat: this.beats[i - 1] || null,
          localFrame: globalFrame - b.start_frame,
          localT: t - b.start_sec,
          duration: Math.max(0.001, b.end_sec - b.start_sec),
          progress: clamp((globalFrame - b.start_frame) / Math.max(1, b.end_frame - b.start_frame)),
        };
      }
    }
    const last = this.beats[this.beats.length - 1];
    if (!last) return null;
    return {
      index: this.beats.length - 1,
      beat: last,
      nextBeat: null,
      prevBeat: this.beats[this.beats.length - 2] || null,
      localFrame: Math.max(0, last.end_frame - last.start_frame - 1),
      localT: Math.max(0, last.end_sec - last.start_sec),
      duration: Math.max(0.001, last.end_sec - last.start_sec),
      progress: 1,
    };
  }

  /** Find word entry inside an optional beat id, supporting substring/normalized match. */
  findWord(query, beatId = null, occurrence = 0) {
    const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9']/g, '');
    const target = norm(query);
    let hits = 0;
    for (const w of this.words) {
      if (beatId && w.beat_id && w.beat_id !== beatId) continue;
      if (norm(w.word) === target) {
        if (hits === occurrence) return w;
        hits++;
      }
    }
    return null;
  }

  /** Trigger progress [0..1] anchored `leadFrames` BEFORE a spoken cue word. */
  cueProgress(globalFrame, query, { beatId = null, leadFrames = 2, durFrames = 10, occurrence = 0 } = {}) {
    const w = this.findWord(query, beatId, occurrence);
    if (!w) return 0;
    const startF = Math.round(w.start * this.fps) - leadFrames;
    return clamp((globalFrame - startF) / Math.max(1, durFrames));
  }

  /** Active word and caption chunk (3-4 word phrase window) at global frame. */
  getActiveWordState(globalFrame) {
    const t = this.frameToSec(globalFrame);
    let activeIdx = -1;
    for (let i = 0; i < this.words.length; i++) {
      if (t >= this.words[i].start - 0.04 && t <= this.words[i].end + 0.08) {
        activeIdx = i;
        break;
      }
      if (t > this.words[i].end) activeIdx = i;
    }
    return {
      t,
      activeIdx,
      activeWord: activeIdx >= 0 ? this.words[activeIdx] : null,
      mouthLevel: this.getMouthLevel(globalFrame),
    };
  }

  /** Group spoken words into compact 2-4 word caption phrases for phone readability. */
  getCaptionPhrase(globalFrame, maxWords = 3) {
    const t = this.frameToSec(globalFrame);
    if (this.words.length === 0) return null;

    // Build deterministic chunks grouped by beat + maxWords + natural pauses > 0.24s.
    const chunks = [];
    let current = [];
    for (let i = 0; i < this.words.length; i++) {
      const w = this.words[i];
      const prev = current[current.length - 1];
      const gap = prev ? w.start - prev.end : 0;
      const beatChanged = prev && prev.beat_id !== w.beat_id;
      const sentenceEnd = prev && /[.!?]$/.test(prev.word);
      if (current.length >= maxWords || gap > 0.24 || beatChanged || sentenceEnd) {
        if (current.length) chunks.push(current);
        current = [w];
      } else {
        current.push(w);
      }
    }
    if (current.length) chunks.push(current);

    for (let ci = 0; ci < chunks.length; ci++) {
      const chunk = chunks[ci];
      const nextChunk = chunks[ci + 1] || null;
      const cStart = chunk[0].start - 0.05;
      const rawEnd = chunk[chunk.length - 1].end + 0.14;
      const cEnd = nextChunk ? Math.min(rawEnd, nextChunk[0].start - 0.02) : rawEnd;
      if (t >= cStart && t <= Math.max(cStart, cEnd)) {
        return {
          words: chunk,
          start: cStart,
          end: Math.max(cStart, cEnd),
          activeIndex: chunk.findIndex((w) => t >= w.start - 0.03 && t <= w.end + 0.06),
        };
      }
    }
    return null;
  }
}
