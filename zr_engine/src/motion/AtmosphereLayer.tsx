import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { microFloat } from "../shared/easing";

export interface AtmosphereLayerProps {
  primaryColor: string;
  secondaryColor: string;
  bgDeep: string;
}

/**
 * Continuous 3-Layer Depth Background (shared across all beats):
 * GPU/Android-optimized: uses multi-stop volumetric radial gradients instead of
 * expensive software CSS blur / SVG feTurbulence filters for 10x faster renders.
 * 1. Far Layer: slow-drifting dual volumetric aurora orbs
 * 2. Mid Layer: subtle architectural dot-grid with gentle parallax camera shift
 * 3. Surface Layer: floating bokeh particles + optical vignette + fine scan texture
 */
export const AtmosphereLayer: React.FC<AtmosphereLayerProps> = ({
  primaryColor,
  secondaryColor,
  bgDeep,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const globalProgress = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Far aurora drifts continuously across beats
  const orb1X = interpolate(globalProgress, [0, 0.5, 1], [18, 76, 32]);
  const orb1Y = interpolate(globalProgress, [0, 0.5, 1], [16, 34, 20]);
  const orb2X = interpolate(globalProgress, [0, 0.5, 1], [82, 24, 74]);
  const orb2Y = interpolate(globalProgress, [0, 0.5, 1], [78, 64, 82]);

  // Mid parallax grid drifts gently
  const gridOffsetX = microFloat(frame, fps, 18, 9.5, 0) - globalProgress * 46;
  const gridOffsetY = microFloat(frame, fps, 14, 8.2, 1.4) - globalProgress * 64;

  return (
    <AbsoluteFill style={{ backgroundColor: bgDeep, overflow: "hidden" }}>
      {/* Layer 1: Volumetric Aurora Glows (multi-stop radial = zero software blur overhead) */}
      <div
        style={{
          position: "absolute",
          left: `${orb1X}%`,
          top: `${orb1Y}%`,
          width: 960,
          height: 960,
          transform: "translate(-50%, -50%)",
          borderRadius: "50%",
          background: `radial-gradient(circle, ${primaryColor}34 0%, ${primaryColor}18 26%, ${primaryColor}08 50%, transparent 72%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: `${orb2X}%`,
          top: `${orb2Y}%`,
          width: 920,
          height: 920,
          transform: "translate(-50%, -50%)",
          borderRadius: "50%",
          background: `radial-gradient(circle, ${secondaryColor}30 0%, ${secondaryColor}14 28%, ${secondaryColor}06 52%, transparent 72%)`,
        }}
      />

      {/* Layer 2: Subtle Parallax Dot-Grid */}
      <div
        style={{
          position: "absolute",
          inset: -120,
          backgroundImage:
            "radial-gradient(rgba(148, 163, 184, 0.17) 1.5px, transparent 1.5px)",
          backgroundSize: "48px 48px",
          transform: `translate3d(${gridOffsetX.toFixed(1)}px, ${gridOffsetY.toFixed(1)}px, 0)`,
          maskImage:
            "radial-gradient(ellipse 80% 70% at 50% 48%, black 35%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 70% at 50% 48%, black 35%, transparent 100%)",
        }}
      />

      {/* Layer 3: Floating Depth Bokeh Particles */}
      {[
        { x: 14, y: 24, size: 7, speed: 5.5, phase: 0.2, color: primaryColor },
        { x: 86, y: 30, size: 5, speed: 6.4, phase: 1.5, color: secondaryColor },
        { x: 22, y: 74, size: 6, speed: 5.9, phase: 2.7, color: secondaryColor },
        { x: 80, y: 68, size: 8, speed: 4.8, phase: 3.9, color: primaryColor },
        { x: 52, y: 14, size: 4, speed: 7.2, phase: 0.9, color: "#F8FAFC" },
      ].map((dot, idx) => {
        const dx = microFloat(frame, fps, 16, dot.speed, dot.phase);
        const dy = microFloat(frame, fps, 22, dot.speed * 1.15, dot.phase + 1.2);
        return (
          <div
            key={idx}
            style={{
              position: "absolute",
              left: `${dot.x}%`,
              top: `${dot.y}%`,
              width: dot.size,
              height: dot.size,
              borderRadius: "50%",
              backgroundColor: dot.color,
              opacity: 0.44,
              boxShadow: `0 0 18px ${dot.color}`,
              transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`,
            }}
          />
        );
      })}

      {/* Optical Vignette */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 88% 82% at 50% 48%, transparent 48%, rgba(2, 5, 12, 0.72) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Subtle Anti-Banding Micro-Texture Overlay (zero CPU SVG filter) */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 1px, transparent 1px, transparent 3px)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
