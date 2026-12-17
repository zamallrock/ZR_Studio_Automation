import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { RobotMood, RobotZRAnimated } from "./RobotZRAnimated";
import { EASE, SPRING } from "../shared/easing";

export type BuddyPose =
  | "stand"
  | "peek-right"
  | "peek-left"
  | "peek-top"
  | "peek-behind-top";

export interface BuddyCue {
  /** Frame when Robot ZR begins moving/reacting to this explanation cue */
  frame: number;
  /** Target Center X in canvas px */
  x: number;
  /** Target Center Y in canvas px */
  y: number;
  /** Playful pose: full body OR peeking half-head from side/top/behind card edge */
  pose?: BuddyPose;
  /** Expressive mood synced to the explanation beat */
  mood?: RobotMood;
  /** Direction Robot ZR looks toward (-1..+1) */
  lookX?: number;
  lookY?: number;
  /** Optional custom size override for this beat */
  size?: number;
  /** Move duration in frames (default: 18) */
  moveFrames?: number;
  /** Higher zIndex = above cards; lower zIndex = peeks out from behind cards/devices */
  zIndex?: number;
}

export interface RobotZRBuddyProps {
  /** Base mascot size in px (default: 92px so face & peeks read clearly) */
  size?: number;
  /** Explanation-synced cues! Whenever omitted, generates lively auto-cues with half-head peeks */
  cues?: BuddyCue[];
  watermarkBottomPx?: number;
  watermarkWidthPx?: number;
  is9x16SafeZone?: boolean;
  opacity?: number;
}

const poseMeta = (pose: BuddyPose | undefined, size: number) => {
  switch (pose) {
    case "peek-right":
      // Tilts inward cleanly with face & eyes visible along right edge
      return { offsetX: size * 0.14, offsetY: 0, rotDeg: -34, clipPath: undefined };
    case "peek-left":
      return { offsetX: -size * 0.14, offsetY: 0, rotDeg: 34, clipPath: undefined };
    case "peek-top":
      // Upside-down curious ceiling peek (half head sticking down)
      return { offsetX: 0, offsetY: -size * 0.34, rotDeg: 180, clipPath: undefined };
    case "peek-behind-top":
      // Half-head popping out cleanly above a card/device/watermark edge!
      return {
        offsetX: 0,
        offsetY: size * 0.14,
        rotDeg: 0,
        clipPath: "inset(0% 0% 42% 0%)",
      };
    default:
      return { offsetX: 0, offsetY: 0, rotDeg: 0, clipPath: undefined };
  }
};

/**
 * Dynamic Story-Aware @zamallrock Mascot Companion:
 * - Follows every explanation cue across the video (looking toward UI/text, cheering on actions)
 * - Supports adorable half-head peeks ("peek-left", "peek-right", "peek-top", "peek-behind-top")
 * - Bouncy parabolic hops, squash-stretch landings, happy ^ ^ eyes & sparkles
 */
export const RobotZRBuddy: React.FC<RobotZRBuddyProps> = ({
  size = 114,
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

  // Lively default cue choreography when caller omits custom cues
  const q1 = Math.round(durationInFrames * 0.22);
  const q2 = Math.round(durationInFrames * 0.45);
  const q3 = Math.round(durationInFrames * 0.7);
  const q4 = Math.round(durationInFrames * 0.88);

  const defaultCues: BuddyCue[] = isHorizontal
    ? [
        { frame: 0, x: width - 44 - badgeW - size * 0.52, y: badgeCenterY - 8, pose: "stand", mood: "excited", lookX: -0.4 },
        { frame: q1, x: width - 16, y: Math.round(height * 0.36), pose: "peek-right", mood: "curious", lookX: -1 },
        { frame: q2, x: Math.round(width * 0.5), y: 24, pose: "peek-top", mood: "peek", lookY: 1 },
        { frame: q3, x: 16, y: Math.round(height * 0.42), pose: "peek-left", mood: "happy", lookX: 1 },
        { frame: q4, x: width - 44 - badgeW - size * 0.52, y: badgeCenterY - 8, pose: "stand", mood: "happy", lookX: 0 },
      ]
    : detected9x16
      ? [
          { frame: 0, x: width / 2 + badgeW / 2 + size * 0.48, y: badgeCenterY - 8, pose: "stand", mood: "excited", lookX: -0.5 },
          { frame: q1, x: 18, y: Math.round(height * 0.35), pose: "peek-left", mood: "curious", lookX: 1 },
          { frame: q2, x: width - 18, y: Math.round(height * 0.32), pose: "peek-right", mood: "peek", lookX: -1 },
          { frame: q3, x: Math.round(width * 0.25), y: 175, pose: "peek-behind-top", mood: "happy", lookY: 1 },
          { frame: q4, x: width / 2 - badgeW / 2 - size * 0.48, y: badgeCenterY - 8, pose: "stand", mood: "happy", lookX: 0.5 },
        ]
      : [
          { frame: 0, x: width / 2 + badgeW / 2 + size * 0.48, y: badgeCenterY - 8, pose: "stand", mood: "excited", lookX: -0.5 },
          { frame: q1, x: width - 18, y: Math.round(height * 0.34), pose: "peek-right", mood: "curious", lookX: -1 },
          { frame: q2, x: 18, y: Math.round(height * 0.36), pose: "peek-left", mood: "peek", lookX: 1 },
          { frame: q3, x: Math.round(width * 0.8), y: 120, pose: "peek-top", mood: "happy", lookY: 1 },
          { frame: q4, x: width / 2 - badgeW / 2 - size * 0.48, y: badgeCenterY - 8, pose: "stand", mood: "happy", lookX: 0.5 },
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

  const curSize = cur.size ?? size;
  const prevSize = prev.size ?? size;
  const moveDur = cur.moveFrames ?? 18;
  const elapsed = Math.max(0, frame - cur.frame);

  const curMeta = poseMeta(cur.pose, curSize);
  const prevMeta = poseMeta(prev.pose, prevSize);

  const isTransitioning = idx > 0 && elapsed < moveDur;
  const tMove =
    idx === 0
      ? 1
      : interpolate(elapsed, [0, moveDur], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE.whipInOut,
        });

  const fromX = prev.x + prevMeta.offsetX;
  const fromY = prev.y + prevMeta.offsetY;
  const toX = cur.x + curMeta.offsetX;
  const toY = cur.y + curMeta.offsetY;

  const arcLift = isTransitioning ? Math.sin(tMove * Math.PI) * -46 : 0;
  const x = fromX + (toX - fromX) * tMove;
  const y = fromY + (toY - fromY) * tMove + arcLift;
  const renderSize = prevSize + (curSize - prevSize) * tMove;

  // Shortest-angle interpolation between peek tilts
  let dRot = curMeta.rotDeg - prevMeta.rotDeg;
  while (dRot > 180) dRot -= 360;
  while (dRot < -180) dRot += 360;
  const baseRot = prevMeta.rotDeg + dRot * tMove;
  const dx = toX - fromX;
  const travelBank = isTransitioning ? Math.sin(tMove * Math.PI) * Math.sign(dx || 1) * 16 : 0;

  // Squash & stretch bounce upon arrival at each cue
  const landElapsed = Math.max(0, elapsed - (idx === 0 ? 0 : moveDur - 2));
  const landBounce =
    landElapsed < 16
      ? spring({ frame: landElapsed, fps, config: SPRING.elastic })
      : 1;
  const landScaleX = landElapsed < 16 ? interpolate(landBounce, [0, 0.45, 1], [1.14, 0.92, 1]) : 1;
  const landScaleY = landElapsed < 16 ? interpolate(landBounce, [0, 0.45, 1], [0.86, 1.1, 1]) : 1;

  const introP = spring({ frame, fps, config: SPRING.snappy });
  const curMood: RobotMood = cur.mood ?? "idle";
  const curZ = cur.zIndex ?? (cur.pose === "peek-behind-top" ? 15 : 42);

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        transform: `translate3d(${(x - renderSize / 2).toFixed(2)}px, ${(y - renderSize / 2).toFixed(2)}px, 0) rotate(${(baseRot + travelBank).toFixed(2)}deg) scale(${(landScaleX * introP).toFixed(4)}, ${(landScaleY * introP).toFixed(4)})`,
        opacity: opacity * Math.min(1, introP * 1.6),
        clipPath: !isTransitioning ? curMeta.clipPath : undefined,
        pointerEvents: "none",
        zIndex: curZ,
        filter: "drop-shadow(0 8px 16px rgba(6, 7, 20, 0.55))",
      }}
    >
      <RobotZRAnimated
        size={renderSize}
        withAppTile={false}
        playEntrance={false}
        idPrefix="zr_buddy"
        mood={curMood}
        lookX={cur.lookX ?? 0}
        lookY={cur.lookY ?? 0}
      />
    </div>
  );
};
