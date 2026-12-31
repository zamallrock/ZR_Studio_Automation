import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export interface CaptionToken {
  text: string;
  startFrame: number;
  endFrame: number;
}

export interface CaptionLine {
  startFrame: number;
  endFrame: number;
  tokens: CaptionToken[];
}

export interface SceneCaptionsProps {
  lines: CaptionLine[];
  /** Active spoken word pill background color (default: zamallrock-intro "#C084FC") */
  accentColor?: string;
  /** Optional scene length when mounted inside a transitioning <Sequence> */
  sceneDurationFrames?: number;
  /** Bottom offset in px (default: 396 for 9:16 Safe-Zone; pass 106 for standalone 2:3) */
  bottomPx?: number;
  /** Left/right horizontal padding inside safe zone */
  paddingLeftPx?: number;
  paddingRightPx?: number;
  maxWidthPx?: number;
  fontSizePx?: number;
  /** Delay before fade-in when inside a Sequence transition (0 when mounted at root) */
  fadeInDelayFrames?: number;
  /** Optional frame after which captions fade out completely (used before OutroScene) */
  hideAfterFrame?: number;
}

const estimateSyllables = (word: string): number => {
  const clean = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!clean) return 1;
  if (clean.length <= 3 && word === word.toUpperCase() && /[A-Z]/.test(word)) {
    return Math.max(1, clean.length);
  }
  const groups = clean.match(/[aiueo]+|[0-9]+/g);
  return Math.max(1, groups ? groups.length : Math.ceil(clean.length / 3));
};

/**
 * Fallback phrase + word-highlight builder when explicit timestamps from
 * `build_voiceover.py` (`episode.caption_lines`) are not yet provided.
 */
export const buildAutoCaptionLines = (
  text: string,
  startFrame: number,
  durationFrames: number,
  maxWordsPerLine = 5,
): CaptionLine[] => {
  const rawWords = (text || "").trim().split(/\s+/).filter(Boolean);
  if (rawWords.length === 0 || durationFrames <= 0) return [];

  const chunks: string[][] = [];
  let buf: string[] = [];
  for (const w of rawWords) {
    buf.push(w);
    const charLen = buf.join(" ").length;
    const hasPunct = /[,.;:!?]$/.test(w);
    if (
      buf.length >= maxWordsPerLine ||
      charLen >= 28 ||
      (hasPunct && buf.length >= 2)
    ) {
      chunks.push(buf);
      buf = [];
    }
  }
  if (buf.length > 0) chunks.push(buf);

  const weights = rawWords.map(
    (w) => estimateSyllables(w) + (/[,.;:!?]$/.test(w) ? 0.9 : 0),
  );
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
  const endLimit = startFrame + Math.max(12, durationFrames);

  let wordIdx = 0;
  let cursor = startFrame;
  const lines: CaptionLine[] = [];

  for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
    const chunk = chunks[cIdx];
    const lineStart = cursor;
    const tokens: CaptionToken[] = [];

    for (let tIdx = 0; tIdx < chunk.length; tIdx++) {
      const isVeryLast = wordIdx === rawWords.length - 1;
      const w = weights[wordIdx];
      const wordFrames = isVeryLast
        ? Math.max(3, endLimit - cursor)
        : Math.max(3, Math.round((w / totalWeight) * durationFrames));
      const tStart = cursor;
      const tEnd = isVeryLast
        ? endLimit
        : Math.min(endLimit, tStart + wordFrames);
      tokens.push({
        text: chunk[tIdx],
        startFrame: tStart,
        endFrame: Math.max(tStart + 1, tEnd),
      });
      cursor = tEnd;
      wordIdx++;
    }

    const lineEnd =
      tokens.length > 0 ? tokens[tokens.length - 1].endFrame : lineStart + 1;
    lines.push({
      startFrame: lineStart,
      endFrame: lineEnd,
      tokens,
    });
  }

  return lines;
};

/**
 * Exact @zamallrock signature caption bar (`zamallrock-intro.mp4` style):
 * Dark translucent rounded pill (`rgba(10, 6, 22, 0.88)`) with spring-pop phrase
 * transitions and per-word highlight pill (`#C084FC` active, `#F8FAFC` past,
 * soft translucent slate upcoming).
 */
export const SceneCaptions: React.FC<SceneCaptionsProps> = ({
  lines,
  accentColor = "#C084FC",
  sceneDurationFrames,
  bottomPx = 396,
  paddingLeftPx = 52,
  paddingRightPx = 52,
  maxWidthPx = 920,
  fontSizePx = 36,
  fadeInDelayFrames = 0,
  hideAfterFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (!lines || lines.length === 0) return null;
  if (typeof hideAfterFrame === "number" && frame >= hideAfterFrame) return null;

  const activeIndex = lines.findIndex(
    (line) => frame >= line.startFrame && frame < line.endFrame,
  );
  const lastLine = lines[lines.length - 1];
  const trailingFadeFrames = 12;
  const isTrailingHold =
    activeIndex < 0 &&
    lastLine &&
    frame >= lastLine.endFrame &&
    frame < lastLine.endFrame + trailingFadeFrames;

  const currentLine =
    activeIndex >= 0 ? lines[activeIndex] : isTrailingHold ? lastLine : null;

  if (!currentLine) return null;

  const resolvedIndex = activeIndex >= 0 ? activeIndex : lines.length - 1;
  const localFrame = Math.max(0, frame - currentLine.startFrame);
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 20, stiffness: 240, mass: 0.7 },
  });

  const fadeIn =
    fadeInDelayFrames > 0
      ? interpolate(
          frame,
          [fadeInDelayFrames, fadeInDelayFrames + 6],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        )
      : 1;
  const trailingFade = isTrailingHold
    ? interpolate(
        frame,
        [lastLine.endFrame, lastLine.endFrame + trailingFadeFrames],
        [1, 0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
      )
    : 1;
  const fadeOut = sceneDurationFrames
    ? interpolate(
        frame,
        [sceneDurationFrames - 18, sceneDurationFrames - 11],
        [1, 0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
      )
    : 1;
  const hideFade =
    typeof hideAfterFrame === "number"
      ? interpolate(
          frame,
          [hideAfterFrame - 6, hideAfterFrame],
          [1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        )
      : 1;
  const wrapOpacity = fadeIn * fadeOut * trailingFade * hideFade;

  return (
    <div
      style={{
        position: "absolute",
        bottom: bottomPx,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        paddingLeft: paddingLeftPx,
        paddingRight: paddingRightPx,
        pointerEvents: "none",
        opacity: wrapOpacity,
        zIndex: 45,
      }}
    >
      <div
        style={{
          maxWidth: maxWidthPx,
          padding: "14px 24px",
          borderRadius: 24,
          backgroundColor: "rgba(10, 6, 22, 0.88)",
          border: "1.5px solid rgba(216, 180, 254, 0.22)",
          boxShadow: "0 16px 42px rgba(0, 0, 0, 0.6)",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          gap: "6px 10px",
          transform: `translateY(${interpolate(pop, [0, 1], [10, 0]).toFixed(2)}px) scale(${interpolate(pop, [0, 1], [0.95, 1]).toFixed(4)})`,
        }}
      >
        {currentLine.tokens.map((tok, i) => {
          const isActive = frame >= tok.startFrame && frame < tok.endFrame;
          const isPast = frame >= tok.endFrame;
          const activeScale = isActive ? 1.06 : 1;

          return (
            <span
              key={`${resolvedIndex}-${i}`}
              style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: fontSizePx,
                fontWeight: 700,
                lineHeight: 1.24,
                padding: "3px 12px",
                borderRadius: 12,
                backgroundColor: isActive ? accentColor : "transparent",
                color: isActive
                  ? "#070510"
                  : isPast
                    ? "#F8FAFC"
                    : "rgba(226, 232, 240, 0.72)",
                transform: `scale(${activeScale})`,
                display: "inline-block",
              }}
            >
              {tok.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
