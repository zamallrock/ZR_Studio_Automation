import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, SPRING, microFloat, progressBetween, staggeredSpring } from "../shared/easing";

export interface FluidCardProps {
  children: React.ReactNode;
  index?: number;
  startFrame?: number;
  stepFrames?: number;
  accentColor?: string;
  cardBg?: string;
  cardBorder?: string;
  tiltDirection?: "left" | "right" | "up";
  glintDelay?: number;
  floatPhase?: number;
  style?: React.CSSProperties;
}

/**
 * 2.5D Glassmorphic Motion Card:
 * - Perspective tilt entrance (rotateX / rotateY) that flattens organically on settle
 * - Specular diagonal light sheen sweeping across glass surface
 * - Continuous subtle buoyancy float so cards feel alive in 3D space
 */
export const FluidCard: React.FC<FluidCardProps> = ({
  children,
  index = 0,
  startFrame = 8,
  stepFrames = 6,
  accentColor = "#C084FC",
  cardBg = "linear-gradient(155deg, rgba(29, 18, 54, 0.88) 0%, rgba(12, 7, 25, 0.94) 100%)",
  cardBorder = "rgba(192, 132, 252, 0.24)",
  tiltDirection = "up",
  glintDelay = 20,
  floatPhase = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const p = staggeredSpring(frame, fps, index, {
    startFrame,
    stepFrames,
    config: SPRING.snappy,
  });

  const opacity = interpolate(p, [0, 0.45], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scale = interpolate(p, [0, 1], [0.88, 1]);
  const ty = interpolate(p, [0, 1], [68, 0]);
  const rotX =
    tiltDirection === "up" ? interpolate(p, [0, 1], [16, 0]) : interpolate(p, [0, 1], [6, 0]);
  const rotY =
    tiltDirection === "left"
      ? interpolate(p, [0, 1], [-14, 0])
      : tiltDirection === "right"
        ? interpolate(p, [0, 1], [14, 0])
        : 0;

  // Living buoyancy after settle
  const hoverY = microFloat(frame, fps, 4.5, 4.6, floatPhase + index * 1.1) * Math.min(1, p);

  // Diagonal specular glint sweep
  const glintStart = startFrame + index * stepFrames + glintDelay;
  const glintP = progressBetween(frame, glintStart, 36, EASE.whipInOut);
  const glintX = interpolate(glintP, [0, 1], [-130, 230]);
  const glintOpacity = interpolate(glintP, [0, 0.25, 0.75, 1], [0, 0.34, 0.34, 0]);

  return (
    <div
      style={{
        perspective: 1100,
        opacity,
        width: style?.width,
      }}
    >
      <div
        style={{
          position: "relative",
          overflow: "hidden",
          borderRadius: 28,
          background: cardBg,
          border: `1.5px solid ${cardBorder}`,
          boxShadow: `0 22px 54px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.13), 0 0 0 1px ${accentColor}1F`,
          transform: `translate3d(0, ${(ty + hoverY).toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`,
          transformStyle: "preserve-3d",
          ...style,
        }}
      >
        {/* Top subtle rim glow */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: "12%",
            right: "12%",
            height: 2,
            background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
            opacity: 0.75,
            pointerEvents: "none",
          }}
        />

        {/* Specular light sweep */}
        <div
          style={{
            position: "absolute",
            top: "-40%",
            left: `${glintX}%`,
            width: "42%",
            height: "180%",
            transform: "rotate(24deg)",
            background:
              "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.28) 50%, transparent 100%)",
            opacity: glintOpacity,
            pointerEvents: "none",
          }}
        />

        {children}
      </div>
    </div>
  );
};
