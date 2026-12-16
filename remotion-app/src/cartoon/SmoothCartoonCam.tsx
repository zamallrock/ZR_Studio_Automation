import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SPRING } from "../shared/easing";

export type CartoonEnterStyle = "none" | "slide-up" | "slide-left" | "zoom-in";

export interface SmoothCartoonCamProps {
  children: React.ReactNode;
  durationInFrames: number;
  enter?: CartoonEnterStyle;
  driftScale?: number;
}

/**
 * Pure-2D Glitch-Free Cinematic Camera for Thick-Ink SVG Scenes:
 * - Zero CSS filter:blur() and zero 3D perspective/rotateY so headless Chromium Skia
 *   never suffers tile-buffer corruption on CPU/software renderers.
 * - Pair with 12-frame overlapping <Sequence> beats for zero black flashes between cuts.
 */
export const SmoothCartoonCam: React.FC<SmoothCartoonCamProps> = ({
  children,
  durationInFrames,
  enter = "zoom-in",
  driftScale = 0.032,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterP =
    enter === "none"
      ? 1
      : spring({ frame, fps, config: SPRING.snappy, durationInFrames: 18 });

  const drift = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, driftScale], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });

  let tx = 0;
  let ty = 0;
  let scale = 1 + drift;
  let opacity = 1;

  if (enter === "slide-up") {
    ty = interpolate(enterP, [0, 1], [140, 0]);
    opacity = interpolate(frame, [0, 8], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (enter === "slide-left") {
    tx = interpolate(enterP, [0, 1], [160, 0]);
    opacity = interpolate(frame, [0, 8], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (enter === "zoom-in") {
    scale = interpolate(enterP, [0, 1], [1.06, 1]) + drift;
    opacity = interpolate(frame, [0, 8], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }

  return (
    <AbsoluteFill style={{ opacity, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
          transformOrigin: "50% 45%",
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
