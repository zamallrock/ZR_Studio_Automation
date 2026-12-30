import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, curveVelocity, microFloat, progressBetween } from "../shared/easing";

export type CameraTransitionStyle =
  | "zoom-in"
  | "zoom-out"
  | "whip-up"
  | "whip-left"
  | "dolly-left"
  | "dolly-right";

export interface CameraRigProps {
  children: React.ReactNode;
  /** Entrance transition feel */
  enterStyle?: CameraTransitionStyle;
  /** Exit transition feel */
  exitStyle?: CameraTransitionStyle;
  /** Frames for entrance whip (default 22) */
  enterFrames?: number;
  /** Frames for exit whip (default 18) */
  exitFrames?: number;
  /** Subtle continuous push-in over scene lifetime (default 0.045) */
  driftScale?: number;
  /** Optional subtle continuous pan across X in px (default 0) */
  panX?: number;
  /** Optional subtle continuous pan across Y in px (default 0) */
  panY?: number;
  /** Disable exit motion (useful on final outro scene) */
  noExit?: boolean;
  /** Explicit scene duration inside Sequence (avoids reading root durationInFrames) */
  sceneDurationFrames?: number;
  /** Cap dynamic velocity motion blur in px (default 1.6; 0 = razor-sharp always) */
  maxBlurPx?: number;
}

/**
 * Continuous 2.5D Cinema Camera Rig:
 * - Whip/zoom/3D-dolly entrance with subtle velocity-coupled motion blur & Dutch roll settle
 * - Continuous micro push-in, optional dolly pan, & organic camera breathing (never static like PPT)
 * - Anticipation & kinetic exit that hands momentum to the next beat
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  children,
  enterStyle = "zoom-in",
  exitStyle = "zoom-in",
  enterFrames = 22,
  exitFrames = 18,
  driftScale = 0.045,
  panX = 0,
  panY = 0,
  noExit = false,
  sceneDurationFrames,
  maxBlurPx = 1.6,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const sceneDur = sceneDurationFrames ?? durationInFrames;

  const enterFn = (f: number) => progressBetween(f, 0, enterFrames, EASE.expoOut);
  const exitStart = Math.max(enterFrames + 6, sceneDur - exitFrames);
  const exitFn = (f: number) =>
    noExit ? 0 : progressBetween(f, exitStart, exitFrames, EASE.expoIn);

  const enterP = enterFn(frame);
  const exitP = exitFn(frame);

  // Instantaneous velocity drives subtle optical motion blur ONLY during peak whip frames
  const enterVel = curveVelocity(enterFn, frame);
  const exitVel = curveVelocity(exitFn, frame);
  const rawBlur = (enterVel + exitVel) * 14;
  const blurPx = maxBlurPx > 0 ? Math.min(maxBlurPx, rawBlur) : 0;

  // Continuous slow push-in + optional dolly pan + gentle handheld breathing
  const lifeProgress = interpolate(frame, [0, sceneDur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const baseScale = 1 + lifeProgress * driftScale;
  const driftX = (lifeProgress - 0.5) * panX;
  const driftY = (lifeProgress - 0.5) * panY;
  const breathX = microFloat(frame, fps, 5, 5.2, 0.4);
  const breathY = microFloat(frame, fps, 6, 4.4, 1.8);

  // Entrance offsets
  let txIn = 0;
  let tyIn = 0;
  let scIn = 1;
  let rotIn = 0;
  let rotYIn = 0;

  if (enterStyle === "zoom-in") {
    scIn = interpolate(enterP, [0, 1], [0.84, 1]);
    tyIn = interpolate(enterP, [0, 1], [48, 0]);
    rotIn = interpolate(enterP, [0, 1], [-1.4, 0]);
  } else if (enterStyle === "zoom-out") {
    scIn = interpolate(enterP, [0, 1], [1.22, 1]);
    rotIn = interpolate(enterP, [0, 1], [1.2, 0]);
  } else if (enterStyle === "whip-up") {
    tyIn = interpolate(enterP, [0, 1], [260, 0]);
    scIn = interpolate(enterP, [0, 1], [0.94, 1]);
  } else if (enterStyle === "whip-left") {
    txIn = interpolate(enterP, [0, 1], [240, 0]);
    rotIn = interpolate(enterP, [0, 1], [1.8, 0]);
  } else if (enterStyle === "dolly-left") {
    txIn = interpolate(enterP, [0, 1], [180, 0]);
    scIn = interpolate(enterP, [0, 1], [0.92, 1]);
    rotYIn = interpolate(enterP, [0, 1], [-8, 0]);
  } else if (enterStyle === "dolly-right") {
    txIn = interpolate(enterP, [0, 1], [-180, 0]);
    scIn = interpolate(enterP, [0, 1], [0.92, 1]);
    rotYIn = interpolate(enterP, [0, 1], [8, 0]);
  }

  // Exit offsets (momentum hand-off)
  let txOut = 0;
  let tyOut = 0;
  let scOut = 1;
  let rotOut = 0;
  let rotYOut = 0;

  if (!noExit && exitP > 0) {
    if (exitStyle === "zoom-in") {
      scOut = interpolate(exitP, [0, 1], [1, 1.18]);
      tyOut = interpolate(exitP, [0, 1], [0, -36]);
      rotOut = interpolate(exitP, [0, 1], [0, 1.1]);
    } else if (exitStyle === "zoom-out") {
      scOut = interpolate(exitP, [0, 1], [1, 0.85]);
      rotOut = interpolate(exitP, [0, 1], [0, -1.2]);
    } else if (exitStyle === "whip-up") {
      tyOut = interpolate(exitP, [0, 1], [0, -240]);
      scOut = interpolate(exitP, [0, 1], [1, 0.94]);
    } else if (exitStyle === "whip-left") {
      txOut = interpolate(exitP, [0, 1], [0, -240]);
      rotOut = interpolate(exitP, [0, 1], [0, -1.6]);
    } else if (exitStyle === "dolly-left") {
      txOut = interpolate(exitP, [0, 1], [0, -180]);
      scOut = interpolate(exitP, [0, 1], [1, 0.92]);
      rotYOut = interpolate(exitP, [0, 1], [0, 8]);
    } else if (exitStyle === "dolly-right") {
      txOut = interpolate(exitP, [0, 1], [0, 180]);
      scOut = interpolate(exitP, [0, 1], [1, 0.92]);
      rotYOut = interpolate(exitP, [0, 1], [0, -8]);
    }
  }

  const opacityIn = interpolate(enterP, [0, 0.55], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacityOut = noExit
    ? 1
    : interpolate(exitP, [0.35, 1], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  const finalScale = baseScale * scIn * scOut;
  const finalX = breathX + driftX + txIn + txOut;
  const finalY = breathY + driftY + tyIn + tyOut;
  const finalRot = rotIn + rotOut;
  const finalRotY = rotYIn + rotYOut;

  return (
    <AbsoluteFill
      style={{
        perspective: 1400,
        opacity: opacityIn * opacityOut,
      }}
    >
      <AbsoluteFill
        style={{
          transform: `translate3d(${finalX.toFixed(2)}px, ${finalY.toFixed(2)}px, 0) scale(${finalScale.toFixed(4)}) rotate(${finalRot.toFixed(2)}deg) rotateY(${finalRotY.toFixed(2)}deg)`,
          filter: blurPx >= 0.45 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
