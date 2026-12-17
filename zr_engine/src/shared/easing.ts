import { Easing, interpolate, spring } from "remotion";

/**
 * Studio-grade spring physics presets (non-PPT feel).
 * Choose the right weight for each element role.
 */
export const SPRING = {
  /** Fast whip entrance with zero sloppy wobble (hero headlines, camera moves) */
  silk: { damping: 24, stiffness: 150, mass: 0.9 },
  /** Crisp UI card landing with subtle micro-overshoot */
  snappy: { damping: 16, stiffness: 220, mass: 0.78 },
  /** Punchy pop for badges, pills, icons, highlight tags */
  elastic: { damping: 11, stiffness: 240, mass: 0.65 },
  /** Heavy cinema push / macro camera lock */
  heavy: { damping: 30, stiffness: 95, mass: 1.4 },
  /** Ultra-fast whip transition impulse */
  whip: { damping: 22, stiffness: 290, mass: 0.6 },
} as const;

/**
 * Hand-tuned cubic-bezier curves (After Effects Speed Graph equivalents).
 */
export const EASE = {
  /** Fast-out, silky slow-in landing (signature Apple/Linear curve) */
  expoOut: Easing.bezier(0.16, 1, 0.3, 1),
  /** Sharp punchy deceleration */
  quintOut: Easing.bezier(0.22, 1, 0.36, 1),
  /** Whip acceleration into fast exit */
  expoIn: Easing.bezier(0.7, 0, 0.84, 0),
  /** Symmetrical S-whip for camera pans and morphs */
  whipInOut: Easing.bezier(0.76, 0, 0.24, 1),
  /** Subtle pullback anticipation before launch */
  anticipate: Easing.bezier(0.36, 0, 0.66, -0.56),
} as const;

/**
 * Clamp helper for clean frame-driven progress (0..1).
 */
export const progressBetween = (
  frame: number,
  startFrame: number,
  durationFrames: number,
  easing: (t: number) => number = EASE.expoOut,
): number => {
  if (durationFrames <= 0) return frame >= startFrame ? 1 : 0;
  return interpolate(frame, [startFrame, startFrame + durationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });
};

/**
 * Staggered spring progress (0..1) for overlapping lists/words/cards.
 * Default step = 4 frames (~66ms at 60fps) for fluid ripple choreography.
 */
export const staggeredSpring = (
  frame: number,
  fps: number,
  index: number,
  options?: {
    startFrame?: number;
    stepFrames?: number;
    config?: { damping?: number; stiffness?: number; mass?: number };
  },
): number => {
  const start = options?.startFrame ?? 0;
  const step = options?.stepFrames ?? 4;
  const local = frame - (start + index * step);
  if (local <= 0) return 0;
  return spring({
    frame: local,
    fps,
    config: options?.config ?? SPRING.snappy,
  });
};

/**
 * Computes instantaneous per-frame velocity of any curve fn(frame).
 * Used to drive realistic velocity-coupled motion blur & subtle dynamic skew.
 */
export const curveVelocity = (fn: (f: number) => number, frame: number): number => {
  return Math.abs(fn(frame) - fn(Math.max(0, frame - 1)));
};

/**
 * Smooth continuous organic drift so the screen is never frozen/dead like PPT.
 */
export const microFloat = (
  frame: number,
  fps: number,
  amplitudePx = 8,
  periodSec = 4.2,
  phase = 0,
): number => {
  const t = (frame / fps / periodSec) * Math.PI * 2 + phase;
  return Math.sin(t) * amplitudePx;
};
