import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, SPRING, progressBetween, staggeredSpring } from "../shared/easing";

export interface MaskedLineProps {
  children: React.ReactNode;
  startFrame?: number;
  durationFrames?: number;
  direction?: "up" | "down";
  style?: React.CSSProperties;
}

/**
 * Masked Kinetic Line Reveal:
 * Text slides cleanly out of an invisible clip box with subtle velocity skew
 * instead of sliding across the whole screen like PowerPoint Fly-In.
 */
export const MaskedLineReveal: React.FC<MaskedLineProps> = ({
  children,
  startFrame = 0,
  durationFrames = 26,
  direction = "up",
  style,
}) => {
  const frame = useCurrentFrame();
  const p = progressBetween(frame, startFrame, durationFrames, EASE.expoOut);

  const fromY = direction === "up" ? 118 : -118;
  const translateY = interpolate(p, [0, 1], [fromY, 0]);
  const skewY = interpolate(p, [0, 0.7, 1], [direction === "up" ? 5 : -5, 0.8, 0]);
  const opacity = interpolate(p, [0, 0.35], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ overflow: "hidden", paddingBottom: 6, marginBottom: -6 }}>
      <div
        style={{
          transform: `translateY(${translateY.toFixed(2)}%) skewY(${skewY.toFixed(2)}deg)`,
          opacity,
          transformOrigin: "left bottom",
          ...style,
        }}
      >
        {children}
      </div>
    </div>
  );
};

export interface KineticWordStreamProps {
  text: string;
  highlightWords?: string[];
  accentColor: string;
  accentGlow?: string;
  startFrame?: number;
  stepFrames?: number;
  fontSize?: number;
  fontFamily?: string;
  align?: "left" | "center";
  color?: string;
  lineHeight?: number;
}

/**
 * Word-by-word masked kinetic typography with overlapping rhythm (3-5 frame stagger)
 * and glowing accent treatment for focal keywords.
 */
export const KineticWordStream: React.FC<KineticWordStreamProps> = ({
  text,
  highlightWords = [],
  accentColor,
  accentGlow = "rgba(56, 189, 248, 0.35)",
  startFrame = 0,
  stepFrames = 4,
  fontSize = 78,
  fontFamily = "'Bricolage Grotesque', system-ui, sans-serif",
  align = "center",
  color = "#F8FAFC",
  lineHeight = 1.06,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const words = typeof text === "string" && text.length > 0 ? text.split(" ") : [];
  const normalizedHighlights = Array.isArray(highlightWords)
    ? highlightWords.map((w) => String(w).toLowerCase())
    : [];

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        columnGap: Math.round(fontSize * 0.26),
        rowGap: Math.round(fontSize * 0.08),
        fontFamily,
        fontSize,
        fontWeight: 800,
        lineHeight,
        letterSpacing: "-0.035em",
      }}
    >
      {words.map((word, idx) => {
        const clean = word.replace(/[^a-zA-Z0-9%-]/g, "").toLowerCase();
        const isHighlight = normalizedHighlights.includes(clean);

        const p = staggeredSpring(frame, fps, idx, {
          startFrame,
          stepFrames,
          config: isHighlight ? SPRING.elastic : SPRING.silk,
        });

        const y = interpolate(p, [0, 1], [115, 0]);
        const scale = isHighlight ? interpolate(p, [0, 1], [0.84, 1]) : 1;
        const opacity = interpolate(p, [0, 0.35], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

        return (
          <span
            key={`${word}-${idx}`}
            style={{
              display: "inline-block",
              overflow: "hidden",
              padding: "18px 24px 22px 24px",
              margin: "-18px -24px -22px -24px",
            }}
          >
            <span
              style={{
                display: "inline-block",
                transform: `translateY(${y.toFixed(2)}%) scale(${scale.toFixed(3)})`,
                opacity,
                color: isHighlight ? accentColor : color,
                textShadow: isHighlight ? `0 0 36px ${accentGlow}` : undefined,
              }}
            >
              {word}
            </span>
          </span>
        );
      })}
    </div>
  );
};

export interface RollingCounterProps {
  from?: number;
  to: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  startFrame?: number;
  durationFrames?: number;
  style?: React.CSSProperties;
}

/**
 * Exponentially decelerating counter (races up quickly then lands smoothly on final value).
 */
export const RollingCounter: React.FC<RollingCounterProps> = ({
  from = 0,
  to,
  decimals = 0,
  prefix = "",
  suffix = "",
  startFrame = 0,
  durationFrames = 42,
  style,
}) => {
  const frame = useCurrentFrame();
  const p = progressBetween(frame, startFrame, durationFrames, EASE.expoOut);
  const val = interpolate(p, [0, 1], [from, to]);

  return (
    <span style={{ fontVariantNumeric: "tabular-nums", ...style }}>
      {prefix}
      {val.toFixed(decimals)}
      {suffix}
    </span>
  );
};
