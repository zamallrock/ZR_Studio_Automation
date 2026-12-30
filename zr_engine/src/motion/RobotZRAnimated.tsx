import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { microFloat } from "../shared/easing";
import { SPRING } from "../shared/easing";

export const LOOP_FRAMES = 120; // 4.0s seamless organic loop @ 30fps

export type RobotMood =
  | "smirk"
  | "idle"
  | "curious"
  | "happy"
  | "excited"
  | "peek"
  | "wink"
  | "starry"
  | "giggle"
  | "mindblown";

export type RobotVariant = "smirk" | "desk" | "think";

export interface RobotZRAnimatedProps {
  /** Render height/box reference in px */
  size?: number;
  /** Choose official Robot ZR artwork: portrait smirk, desk work, or desk think */
  variant?: RobotVariant;
  withAppTile?: boolean;
  playEntrance?: boolean;
  idPrefix?: string;
  /** Mood drives subtle posture energy, glow intensity, and desk <-> think crossfade */
  mood?: RobotMood;
  /** Preserved for prop compatibility (artwork already includes articulated hands) */
  showHands?: boolean;
  /** Subtle 3D turn offset (-1..+1) so Robot ZR subtly faces the active device */
  lookX?: number;
  lookY?: number;
  /** Soft bottom gradient fade so torso blends naturally into dark stages */
  softBottomFade?: boolean;
  /** Subtle ZR purple rim glow behind the artwork */
  rimGlow?: boolean;
  style?: React.CSSProperties;
}

/**
 * Official @zamallrock Robot ZR Component:
 * Powered 100% by the official transparent RGBA WebP artwork
 * (`robot-smirk.webp`, `robot-desk-work.webp`, `robot-desk-think.webp`)
 * with zero old cartoon SVG remnants and organic frame-deterministic motion.
 */
export const RobotZRAnimated: React.FC<RobotZRAnimatedProps> = ({
  size = 640,
  variant = "smirk",
  withAppTile = false,
  playEntrance = false,
  mood = "smirk",
  lookX = 0,
  lookY = 0,
  softBottomFade = false,
  rimGlow = true,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isDesk = variant === "desk" || variant === "think";
  const isHighEnergy =
    mood === "excited" ||
    mood === "happy" ||
    mood === "giggle" ||
    mood === "starry" ||
    mood === "mindblown";

  // Smooth entrance when requested
  const enterP = playEntrance ? spring({ frame, fps, config: SPRING.silk }) : 1;
  const enterOpacity = playEntrance
    ? interpolate(enterP, [0, 0.45], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;
  const enterScale = playEntrance
    ? interpolate(enterP, [0, 1], [0.9, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;
  const enterY = playEntrance
    ? interpolate(enterP, [0, 1], [34, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  // Multi-period organic breathing & subtle 3D lean (never static or robotic)
  const floatY = microFloat(frame, fps, isHighEnergy ? 9 : 6.5, isHighEnergy ? 3.8 : 4.8, 0.2);
  const swayZ = microFloat(frame, fps, isHighEnergy ? 1.8 : 1.15, 6.2, 1.1);
  const swayY = microFloat(frame, fps, 2.2, 7.1, 2.0);
  const breath = microFloat(frame, fps, isHighEnergy ? 0.016 : 0.012, 4.4, 0.7);
  const scaleX = (1 - breath * 0.7) * enterScale;
  const scaleY = (1 + breath) * enterScale;

  // Subtle turn toward HP / Laptop / focal UI
  const targetRotY = Math.max(-9, Math.min(9, lookX * 6.5)) + swayY;
  const targetRotX = Math.max(-4, Math.min(4, -lookY * 3.0));
  const moodTiltZ =
    mood === "curious" ? 2.6 : mood === "wink" ? -2.2 : mood === "smirk" ? -0.8 : 0;
  const finalRotZ = moodTiltZ + swayZ;

  // Soft pulsing antenna LED highlight (exact measured center of robot-smirk.webp: x=51.25%, y=4.92%)
  const ledPulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin((frame / fps) * Math.PI * 1.4));
  const rimPulse = 0.76 + 0.24 * (0.5 + 0.5 * Math.sin((frame / fps) * Math.PI * 0.9 + 0.5));

  // Crossfade desk-work <-> desk-think naturally when variant === "desk"
  const thinkCycle =
    variant === "think"
      ? 1
      : variant === "desk" && mood === "curious"
        ? 1
        : variant === "desk"
          ? interpolate(
              Math.sin((frame / fps / 6.5) * Math.PI * 2 - 1.2),
              [0.35, 0.75],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            )
          : 0;

  // Intrinsic aspect ratios (preserve sharpness with zero distortion)
  const boxW = isDesk ? size : Math.round(size * (584 / 884));
  const boxH = isDesk ? Math.round(size * (480 / 640)) : size;

  const fadeMask = softBottomFade
    ? "linear-gradient(to bottom, #000 0%, #000 76%, transparent 99%)"
    : undefined;

  return (
    <div
      style={{
        position: "relative",
        width: boxW,
        height: boxH,
        perspective: 1100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: enterOpacity,
        ...style,
      }}
    >
      {/* Optional dark obsidian app tile backdrop */}
      {withAppTile && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: Math.round(Math.min(boxW, boxH) * 0.22),
            background: "linear-gradient(145deg, #161826 0%, #0E0F16 60%, #07080D 100%)",
            border: "1.5px solid rgba(192, 132, 252, 0.34)",
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.65)",
          }}
        />
      )}

      {/* Soft ZR Signature purple ambient rim glow (no dashed circles or dots) */}
      {rimGlow && (
        <div
          style={{
            position: "absolute",
            width: isDesk ? boxW * 0.88 : boxW * 1.32,
            height: isDesk ? boxH * 0.86 : boxH * 0.78,
            top: isDesk ? "10%" : "8%",
            borderRadius: "50%",
            background:
              "radial-gradient(ellipse at center, rgba(150, 53, 218, 0.38) 0%, rgba(105, 10, 174, 0.22) 44%, transparent 74%)",
            transform: `scale(${(0.96 + rimPulse * 0.08).toFixed(4)})`,
            opacity: rimPulse,
            filter: "blur(24px)",
            pointerEvents: "none",
          }}
        />
      )}

      {/* Animated official artwork container */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          transformOrigin: "50% 82%",
          transform: `translate3d(0, ${(enterY + floatY).toFixed(2)}px, 0) rotateX(${targetRotX.toFixed(2)}deg) rotateY(${targetRotY.toFixed(2)}deg) rotateZ(${finalRotZ.toFixed(2)}deg) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`,
          filter: "drop-shadow(0 24px 44px rgba(0, 0, 0, 0.72))",
          WebkitMaskImage: fadeMask,
          maskImage: fadeMask,
        }}
      >
        {isDesk ? (
          <>
            <Img
              src={staticFile("robot/robot-desk-work.webp")}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "contain",
                opacity: Math.max(0, Math.min(1, 1 - thinkCycle)),
              }}
            />
            <Img
              src={staticFile("robot/robot-desk-think.webp")}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "contain",
                opacity: Math.max(0, Math.min(1, thinkCycle)),
              }}
            />
          </>
        ) : (
          <>
            <Img
              src={staticFile("robot/robot-smirk.webp")}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                display: "block",
              }}
            />
            {/* Living antenna bulb shimmer synced precisely to measured HD coordinates (51.88%, 4.32%) */}
            <div
              style={{
                position: "absolute",
                left: "51.88%",
                top: "4.32%",
                width: "14%",
                height: "9.2%",
                transform: `translate(-50%, -50%) scale(${(0.85 + ledPulse * 0.35).toFixed(3)})`,
                borderRadius: "50%",
                background:
                  "radial-gradient(circle, rgba(255,255,255,0.92) 0%, rgba(233,213,255,0.52) 40%, rgba(150,53,218,0) 76%)",
                opacity: 0.42 + ledPulse * 0.48,
                pointerEvents: "none",
                mixBlendMode: "screen",
              }}
            />
          </>
        )}
      </div>
    </div>
  );
};
