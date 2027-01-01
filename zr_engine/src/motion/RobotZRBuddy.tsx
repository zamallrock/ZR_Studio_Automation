import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { RobotZRAnimated } from "./RobotZRAnimated";
import type { RobotMood, RobotVariant } from "./RobotZRAnimated";
import { EASE, SPRING } from "../shared/easing";

export type BuddyPose =
  | "stand"
  | "peek-right"
  | "peek-left"
  | "peek-top"
  | "peek-behind-top";

export interface BuddyCue {
  /** Frame when Robot ZR begins moving/reacting to this cue */
  frame: number;
  /** Target Center X in canvas px */
  x: number;
  /** Target Center Y in canvas px */
  y: number;
  pose?: BuddyPose;
  variant?: RobotVariant;
  mood?: RobotMood;
  lookX?: number;
  lookY?: number;
  size?: number;
  moveFrames?: number;
  zIndex?: number;
}

export interface RobotZRBuddyProps {
  size?: number;
  cues?: BuddyCue[];
  watermarkBottomPx?: number;
  watermarkWidthPx?: number;
  is9x16SafeZone?: boolean;
  opacity?: number;
}

const poseMeta = (pose: BuddyPose | undefined) => {
  switch (pose) {
    case "peek-right":
      return { rotDeg: -8, softFade: true };
    case "peek-left":
      return { rotDeg: 8, softFade: true };
    case "peek-top":
      return { rotDeg: 180, softFade: false };
    case "peek-behind-top":
      return { rotDeg: 0, softFade: true };
    default:
      return { rotDeg: 0, softFade: true };
  }
};

/**
 * Dynamic Official Robot ZR Companion:
 * - Renders official Robot ZR artwork (`robot-smirk.webp` / `robot-desk-*.webp`)
 * - Smooth quadratic Bezier travel arcs with 3-frame anticipation crouch
 * - Velocity-coupled bank tilt & soft cushioned elastic landings (zero stiff linear slides)
 */
export const RobotZRBuddy: React.FC<RobotZRBuddyProps> = ({
  size = 180,
  cues,
  watermarkBottomPx,
  watermarkWidthPx,
  is9x16SafeZone = false,
  opacity = 0.98,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames, fps } = useVideoConfig();

  const isHorizontal = width > height;
  const detected9x16 = is9x16SafeZone || (!isHorizontal && height >= 1850);
  const badgeW = watermarkWidthPx ?? (isHorizontal ? 190 : 180);
  const badgeBottom = watermarkBottomPx ?? (detected9x16 ? 330 : 24);
  const badgeCenterY = height - badgeBottom - 25;

  const q1 = Math.round(durationInFrames * 0.25);
  const q2 = Math.round(durationInFrames * 0.55);
  const q3 = Math.round(durationInFrames * 0.85);

  const defaultCues: BuddyCue[] = [
    { frame: 0, x: width / 2 + badgeW / 2 + size * 0.45, y: badgeCenterY - 26, pose: "stand", mood: "smirk", lookX: -0.5 },
    { frame: q1, x: width - 165, y: Math.round(height * 0.34), pose: "peek-right", mood: "curious", lookX: -1 },
    { frame: q2, x: 165, y: Math.round(height * 0.42), pose: "peek-left", mood: "happy", lookX: 1 },
    { frame: q3, x: width / 2 - badgeW / 2 - size * 0.45, y: badgeCenterY - 26, pose: "stand", mood: "smirk", lookX: 0.5 },
  ];

  const activeList = (cues && cues.length > 0 ? cues : defaultCues)
    .slice()
    .sort((a, b) => a.frame - b.frame);

  let idx = 0;
  for (let i = 0; i < activeList.length; i++) {
    if (frame >= activeList[i].frame) idx = i;
  }

  const cur = activeList[idx];
  const prev = idx > 0 ? activeList[idx - 1] : cur;
  const next = idx + 1 < activeList.length ? activeList[idx + 1] : null;

  const curSize = cur.size ?? size;
  const prevSize = prev.size ?? size;
  const moveDur = cur.moveFrames ?? 22;
  const elapsed = Math.max(0, frame - cur.frame);

  const curMeta = poseMeta(cur.pose);
  const prevMeta = poseMeta(prev.pose);

  const isTransitioning = idx > 0 && elapsed < moveDur;
  const tMove =
    idx === 0
      ? 1
      : interpolate(elapsed, [0, moveDur], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE.whipInOut,
        });

  const dx = cur.x - prev.x;
  const dy = cur.y - prev.y;
  const dist = Math.hypot(dx, dy);
  const arcHeight = Math.min(86, Math.max(28, dist * 0.14));
  const ctrlX = (prev.x + cur.x) * 0.5 + (dy !== 0 ? Math.sign(dx || 1) * 16 : 0);
  const ctrlY = Math.min(prev.y, cur.y) - arcHeight;

  const invT = 1 - tMove;
  const x = isTransitioning ? invT * invT * prev.x + 2 * invT * tMove * ctrlX + tMove * tMove * cur.x : cur.x;
  const y = isTransitioning ? invT * invT * prev.y + 2 * invT * tMove * ctrlY + tMove * tMove * cur.y : cur.y;
  const renderSize = prevSize + (curSize - prevSize) * tMove;

  let dRot = curMeta.rotDeg - prevMeta.rotDeg;
  while (dRot > 180) dRot -= 360;
  while (dRot < -180) dRot += 360;
  const baseRot = prevMeta.rotDeg + dRot * tMove;
  const travelBank = isTransitioning
    ? Math.sin(tMove * Math.PI) * Math.max(-12, Math.min(12, dx * 0.025))
    : 0;

  // 3-frame anticipation crouch before jumping to the next cue
  let anticSX = 1;
  let anticSY = 1;
  let anticY = 0;
  if (next) {
    const framesToNext = next.frame - frame;
    if (framesToNext > 0 && framesToNext <= 3) {
      const a = interpolate(framesToNext, [3, 0], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: EASE.expoIn,
      });
      anticSX = 1 + a * 0.06;
      anticSY = 1 - a * 0.08;
      anticY = a * 5;
    }
  }

  // Soft landing cushion
  const landElapsed = Math.max(0, elapsed - (idx === 0 ? 0 : moveDur - 2));
  const landBounce =
    landElapsed < 18
      ? spring({ frame: landElapsed, fps, config: SPRING.elastic })
      : 1;
  const landScaleX =
    landElapsed < 18
      ? interpolate(landBounce, [0, 0.45, 1], [1.08, 0.96, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;
  const landScaleY =
    landElapsed < 18
      ? interpolate(landBounce, [0, 0.45, 1], [0.92, 1.06, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  const introP = spring({ frame, fps, config: SPRING.silk });
  const introScale = interpolate(introP, [0, 1], [0.84, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const introOpacity = interpolate(introP, [0, 0.4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const curZ = cur.zIndex ?? (cur.pose === "peek-behind-top" ? 15 : 42);

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y + anticY,
        transform: `translate(-50%, -50%) rotate(${(baseRot + travelBank).toFixed(2)}deg) scale(${(landScaleX * anticSX * introScale).toFixed(4)}, ${(landScaleY * anticSY * introScale).toFixed(4)})`,
        opacity: opacity * introOpacity,
        pointerEvents: "none",
        zIndex: curZ,
      }}
    >
      <RobotZRAnimated
        size={renderSize}
        variant={cur.variant || "smirk"}
        mood={cur.mood || "smirk"}
        lookX={cur.lookX ?? 0}
        lookY={cur.lookY ?? 0}
        softBottomFade={curMeta.softFade}
        rimGlow={false}
      />
    </div>
  );
};
