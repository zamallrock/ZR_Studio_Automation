import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, SPRING, progressBetween } from "../shared/easing";

export interface PulseBeaconProps {
  color: string;
  size?: number;
  startFrame?: number;
}

/**
 * Expanding sonar/beacon ring for focal nodes, badges, and callouts.
 */
export const PulseBeacon: React.FC<PulseBeaconProps> = ({
  color,
  size = 120,
  startFrame = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);
  const period = Math.round(fps * 1.8);
  const cycle = (local % period) / period;

  const scale = interpolate(cycle, [0, 1], [0.45, 1.45]);
  const opacity = interpolate(cycle, [0, 0.25, 1], [0, 0.55, 0]);

  return (
    <div
      style={{
        position: "absolute",
        width: size,
        height: size,
        borderRadius: "50%",
        border: `2px solid ${color}`,
        transform: `scale(${scale.toFixed(3)})`,
        opacity,
        pointerEvents: "none",
      }}
    />
  );
};

export interface LightSweepOverlayProps {
  color: string;
  startFrame?: number;
  durationFrames?: number;
}

/**
 * Subtle optical transition flare / diagonal light leak on scene hand-offs.
 */
export const LightSweepOverlay: React.FC<LightSweepOverlayProps> = ({
  color,
  startFrame = 0,
  durationFrames = 24,
}) => {
  const frame = useCurrentFrame();
  const p = progressBetween(frame, startFrame, durationFrames, EASE.whipInOut);
  if (p <= 0 || p >= 1) return null;

  const x = interpolate(p, [0, 1], [-120, 140]);
  const opacity = interpolate(p, [0, 0.35, 0.65, 1], [0, 0.26, 0.26, 0]);

  return (
    <AbsoluteFill style={{ overflow: "hidden", pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: "-25%",
          left: `${x}%`,
          width: "55%",
          height: "150%",
          transform: "rotate(18deg)",
          background: `linear-gradient(90deg, transparent 0%, ${color}44 45%, #FFFFFF33 50%, ${color}44 55%, transparent 100%)`,
          opacity,
        }}
      />
    </AbsoluteFill>
  );
};

export interface KineticAccentBarProps {
  color: string;
  secondaryColor?: string;
  startFrame?: number;
  width?: number;
  height?: number;
}

/**
 * Spring-drawn accent underline / divider rule with subtle tip glow.
 */
export const KineticAccentBar: React.FC<KineticAccentBarProps> = ({
  color,
  secondaryColor,
  startFrame = 6,
  width = 160,
  height = 5,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: SPRING.snappy,
  });

  return (
    <div
      style={{
        width: Math.round(width * p),
        height,
        borderRadius: 999,
        background: secondaryColor
          ? `linear-gradient(90deg, ${color}, ${secondaryColor})`
          : color,
        boxShadow: `0 0 18px ${color}66`,
      }}
    />
  );
};
