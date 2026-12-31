/**
 * Anti-robotic 2D Character Acting Rig:
 * - Analytical 2-bone IK limbs (keeps feet planted during crouches & weight shifts)
 * - 3/4 & profile yaw projection (`yaw` in [-1, 1])
 * - Volume-preserving squash & stretch anchored at the floor contact
 * - Secondary overlapping lag on hair/scarf/coat tails
 * - Blink-masked expression transitions (`faceAt`) + organic eye saccades
 * - `getHandWorldPos()` for physically attached props
 * - 3 distinct art skins (`editorial`, `ink-toon`, `sketch-rough`)
 * - `samplePoseTrack()`, `clampCharacterPosition()`, and `drawHostCorner()` for keyframe acting & corner hosts
 */

import { clamp, EASING, lerp, seededRnd, squashScale } from './math.js';
import { ZR_PORTRAIT_SAFE_ZONE } from './camera.js';
import { drawRoughEllipse, drawRoughPath } from './rough.js';

/** Solve 2-bone IK in 2D space. Returns `{ mid, end }` reachable points. */
export function solveIK2Bone(root, target, l1, l2, bendSign = 1) {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy) || 0.001;
  const maxReach = Math.max(0.01, l1 + l2 - 0.5);
  const minReach = Math.abs(l1 - l2) + 0.5;
  const dist = clamp(rawDist, minReach, maxReach);

  const baseAngle = Math.atan2(dy, dx);
  const cosA = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const angleA = Math.acos(cosA);
  const shoulderAngle = baseAngle + bendSign * angleA;

  const mid = {
    x: root.x + Math.cos(shoulderAngle) * l1,
    y: root.y + Math.sin(shoulderAngle) * l1,
  };
  const scaleBack = dist / rawDist;
  const end = {
    x: root.x + dx * scaleBack,
    y: root.y + dy * scaleBack,
  };
  return { mid, end };
}

/** Resolve two-bone joint from angles `{ a, b }` (deg from straight down + lower bend). */
export function solveFK2Bone(root, l1, l2, angles = { a: 0, b: 0 }) {
  const rad1 = ((angles.a ?? 0) * Math.PI) / 180 + Math.PI * 0.5;
  const mid = {
    x: root.x + Math.cos(rad1) * l1,
    y: root.y + Math.sin(rad1) * l1,
  };
  const rad2 = rad1 + ((angles.b ?? 0) * Math.PI) / 180;
  const end = {
    x: mid.x + Math.cos(rad2) * l2,
    y: mid.y + Math.sin(rad2) * l2,
  };
  return { mid, end };
}

/**
 * Compute expression + automatic blink envelope around expression swaps & periodic blinks.
 * `keys`: array of `[timeSec, exprName]` sorted ascending.
 */
export function faceAt(tSec, keys = [[0, 'neutral']], seed = 13) {
  let expr = keys[0]?.[1] || 'neutral';
  let swapBlink = 0;
  for (let i = 0; i < keys.length; i++) {
    const [kt, ke] = keys[i];
    if (tSec >= kt) expr = ke;
    // Blink cleanly across expression swaps (prevents robotic instantaneous pops).
    if (i > 0) {
      const dt = Math.abs(tSec - kt);
      if (dt < 0.08) swapBlink = Math.max(swapBlink, 1 - dt / 0.08);
    }
  }
  // Natural periodic blinks every ~2.3 seconds.
  const cycle = 2.1 + seededRnd(seed, 0) * 0.9;
  const phase = (tSec + seededRnd(seed, 1) * 1.5) % cycle;
  let naturalBlink = 0;
  if (phase < 0.13) {
    naturalBlink = Math.sin((phase / 0.13) * Math.PI);
  }
  return { expr, blink: clamp(Math.max(swapBlink, naturalBlink)) };
}

/** Preset acted poses — expressive, asymmetric, grounded (never stiff symmetry!). */
export const ACTED_POSES = {
  idle_engaged: {
    lean: 4, headTilt: -3, squash: 0,
    armL: { a: 28, b: -38 }, armR: { a: -38, b: -54 },
    handL: 'rest', handR: 'open',
    footLOffset: { x: -5, y: 0 }, footROffset: { x: 6, y: 0 },
  },
  curious_lean: {
    lean: 9, headTilt: 10, squash: 0.04,
    armL: { a: 40, b: -66 }, armR: { a: -38, b: -154 },
    handL: 'hip', handR: 'chin',
    footLOffset: { x: -6, y: 0 }, footROffset: { x: 8, y: 0 },
  },
  anticipation_crouch: {
    lean: 15, headTilt: -8, squash: 0.16,
    armL: { a: 44, b: -54 }, armR: { a: -42, b: 52 },
    handL: 'fist', handR: 'fist',
    footLOffset: { x: -12, y: 0 }, footROffset: { x: 12, y: 0 },
  },
  eureka_point: {
    lean: -7, headTilt: -6, squash: -0.07,
    armL: { a: 42, b: -70 }, armR: { a: -126, b: -18 },
    handL: 'hip', handR: 'point',
    footLOffset: { x: -7, y: 0 }, footROffset: { x: 9, y: 0 },
  },
  overwhelmed: {
    lean: -8, headTilt: 10, squash: 0.08,
    armL: { a: 112, b: 42 }, armR: { a: -116, b: -48 },
    handL: 'open', handR: 'open',
    footLOffset: { x: -10, y: 0 }, footROffset: { x: 10, y: 0 },
  },
  present_callout: {
    lean: 5, headTilt: -3, squash: -0.02,
    armL: { a: 34, b: -48 }, armR: { a: -68, b: -38 },
    handL: 'open', handR: 'open',
    footLOffset: { x: -5, y: 0 }, footROffset: { x: 8, y: 0 },
  },
  phone_scroll: {
    lean: 9, headTilt: 13, squash: 0.02,
    armL: { a: 44, b: -46 }, armR: { a: -34, b: -74 },
    handL: 'rest', handR: 'hold_phone',
    footLOffset: { x: -6, y: 0 }, footROffset: { x: 7, y: 0 },
  },
  shocked_recoil: {
    lean: -11, headTilt: -7, squash: -0.08,
    armL: { a: 124, b: 36 }, armR: { a: -124, b: -36 },
    handL: 'open', handR: 'open',
    footLOffset: { x: -12, y: 0 }, footROffset: { x: 10, y: 0 },
  },
  head_clutch: {
    lean: 6, headTilt: 10, squash: 0.10,
    armL: { a: 116, b: 92 }, armR: { a: -112, b: -92 },
    handL: 'open', handR: 'open',
    footLOffset: { x: -8, y: 0 }, footROffset: { x: 8, y: 0 },
  },
  desk_slump: {
    lean: 19, headTilt: 18, squash: 0.12,
    armL: { a: 34, b: -24 }, armR: { a: -18, b: -24 },
    handL: 'rest', handR: 'rest',
    footLOffset: { x: -8, y: 0 }, footROffset: { x: 10, y: 0 },
  },
  thumbs_up_proud: {
    lean: -5, headTilt: -4, squash: -0.04,
    armL: { a: 42, b: -72 }, armR: { a: -110, b: -28 },
    handL: 'hip', handR: 'thumbs_up',
    footLOffset: { x: -7, y: 0 }, footROffset: { x: 9, y: 0 },
  },
  walking_step: (phase, stride = 38) => {
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    return {
      lean: 7,
      headTilt: c * 2.5,
      squash: -Math.abs(s) * 0.04,
      footLOffset: { x: s * stride, y: Math.max(0, -c) * -22 },
      footROffset: { x: -s * stride, y: Math.max(0, c) * -22 },
      armL: { a: 28 - s * 36, b: -24 },
      armR: { a: -28 + s * 36, b: -24 },
    };
  },
};

/** Smoothly interpolate between two pose objects so character acting flows naturally. */
export function blendPose(poseA, poseB, t) {
  const u = clamp(t, 0, 1);
  const a = poseA || {};
  const b = poseB || {};
  const out = { ...a, ...b };
  for (const k of ['x', 'y', 'scale', 'yaw', 'lean', 'headTilt', 'squash', 'jumpY', 'sway', 'look', 'talkAmp']) {
    if (a[k] !== undefined || b[k] !== undefined) {
      out[k] = lerp(a[k] ?? 0, b[k] ?? 0, u);
    }
  }
  const armLA = a.armL || { a: 16, b: -20 };
  const armLB = b.armL || armLA;
  out.armL = { a: lerp(armLA.a ?? 0, armLB.a ?? 0, u), b: lerp(armLA.b ?? 0, armLB.b ?? 0, u) };
  const armRA = a.armR || { a: -20, b: -35 };
  const armRB = b.armR || armRA;
  out.armR = { a: lerp(armRA.a ?? 0, armRB.a ?? 0, u), b: lerp(armRA.b ?? 0, armRB.b ?? 0, u) };
  if (a.footLOffset || b.footLOffset) {
    const fA = a.footLOffset || { x: 0, y: 0 };
    const fB = b.footLOffset || { x: 0, y: 0 };
    out.footLOffset = { x: lerp(fA.x ?? 0, fB.x ?? 0, u), y: lerp(fA.y ?? 0, fB.y ?? 0, u) };
  }
  if (a.footROffset || b.footROffset) {
    const fA = a.footROffset || { x: 0, y: 0 };
    const fB = b.footROffset || { x: 0, y: 0 };
    out.footROffset = { x: lerp(fA.x ?? 0, fB.x ?? 0, u), y: lerp(fA.y ?? 0, fB.y ?? 0, u) };
  }
  out.handL = u >= 0.5 ? (b.handL ?? a.handL) : (a.handL ?? b.handL);
  out.handR = u >= 0.5 ? (b.handR ?? a.handR) : (a.handR ?? b.handR);
  out.expr = u >= 0.5 ? (b.expr ?? a.expr) : (a.expr ?? b.expr);
  out.mouthLevel = u >= 0.5 ? (b.mouthLevel ?? a.mouthLevel) : (a.mouthLevel ?? b.mouthLevel);
  return out;
}

const TRACK_EASES = {
  linear: (t) => t,
  in: (t) => t * t * t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  snappy: (t) => EASING.entranceSharp(t),
  pop: (t) => EASING.expressivePop(t),
};

/**
 * Sample a keyframe pose track at `tSec`.
 * keys: `[{ t: 0, pose: 'phone_scroll' | {...partial}, ease?: 'out'|'in'|'inOut'|'snappy'|'pop'|fn }, ...]`
 */
export function samplePoseTrack(keys, tSec, basePose = ACTED_POSES.idle_engaged) {
  if (!Array.isArray(keys) || keys.length === 0) return { ...basePose };
  const resolvePose = (p) => {
    if (typeof p === 'string') return { ...basePose, ...(ACTED_POSES[p] || {}) };
    return { ...basePose, ...(p || {}) };
  };
  if (tSec <= keys[0].t) return resolvePose(keys[0].pose);
  for (let i = 1; i < keys.length; i++) {
    if (tSec <= keys[i].t) {
      const a = keys[i - 1];
      const b = keys[i];
      const u = clamp((tSec - a.t) / Math.max(1e-6, b.t - a.t), 0, 1);
      const easeFn = typeof b.ease === 'function' ? b.ease : (TRACK_EASES[b.ease] || TRACK_EASES.inOut);
      return blendPose(resolvePose(a.pose), resolvePose(b.pose), easeFn(u));
    }
  }
  return resolvePose(keys[keys.length - 1].pose);
}

/** Keep a character's coordinates inside the zr-motion-aligned 9:16 safe-zone stage. */
export function clampCharacterPosition(
  x,
  y,
  halfW = 90,
  charHeight = 260,
  frameW = 1080,
  frameH = 1920,
  {
    marginX = undefined,
    marginLeft = undefined,
    marginRight = undefined,
    topMargin = ZR_PORTRAIT_SAFE_ZONE.top,
    bottomPad = ZR_PORTRAIT_SAFE_ZONE.bottomPad,
    bottomMaxY = undefined,
  } = {}
) {
  const leftPad = marginLeft ?? marginX ?? ZR_PORTRAIT_SAFE_ZONE.left;
  const rightPad = marginRight ?? marginX ?? ZR_PORTRAIT_SAFE_ZONE.rightPad;
  const resolvedBottomMax = bottomMaxY ?? (frameH - bottomPad);
  const minX = leftPad + halfW;
  const maxX = Math.max(minX, frameW - rightPad - halfW);
  const minY = topMargin + charHeight * 0.5;
  const maxY = Math.max(minY, Math.min(frameH - 380, resolvedBottomMax));
  return {
    x: clamp(x, minX, maxX),
    y: clamp(y, minY, maxY),
  };
}

export const CHARACTER_LOOKS = {
  zr_hoodie: {
    skin: 'ink-toon',
    head: '#f6d5b8',
    hair: '#261e3d',
    top: '#7c3aed',
    bottom: '#2a3750',
    shoe: '#f8fafc',
    sole: '#9635da',
    ink: '#0f172a',
    accent: '#e9d5ff',
    hairStyle: 'spiky',
    hoodie: true,
    hoodieBadge: 'ZR',
    blush: true,
  },
  aria: {
    skin: 'editorial',
    head: '#f4d3b8',
    hair: '#1f2336',
    top: '#3b82f6',
    bottom: '#1e293b',
    shoe: '#f8fafc',
    ink: '#161822',
    accent: '#fbbf24',
    hairStyle: 'bob',
  },
  leo: {
    skin: 'ink-toon',
    head: '#f1c9a5',
    hair: '#2b1d2e',
    top: '#ef6c4d',
    bottom: '#273043',
    shoe: '#e2e8f0',
    ink: '#221526',
    accent: '#ffd166',
    hairStyle: 'tuft',
  },
  sketch: {
    skin: 'sketch-rough',
    head: '#fffdf7',
    hair: '#1e293b',
    top: '#fef08a',
    bottom: '#334155',
    shoe: '#1e293b',
    ink: '#171717',
    accent: '#fb7185',
    hairStyle: 'messy',
  },
  pip: {
    skin: 'stick-expressive',
    head: '#ffffff',
    hair: '#18181b',
    top: '#18181b',
    bottom: '#18181b',
    shoe: '#f97316',
    ink: '#18181b',
    accent: '#f97316',
    hairStyle: 'none',
  },
  pip_light: {
    skin: 'stick-expressive',
    head: '#fffcf5',
    hair: '#1c1427',
    top: '#f8fafc',
    bottom: '#f8fafc',
    shoe: '#fbbf24',
    ink: '#1c1427',
    accent: '#fbbf24',
    hairStyle: 'none',
  },
  fox: {
    skin: 'ink-toon',
    head: '#ea580c',
    hair: '#ea580c',
    top: '#ea580c',
    bottom: '#c2410c',
    shoe: '#261a14',
    ink: '#261a14',
    accent: '#fed7aa',
    muzzle: '#fff7ed',
    tailTip: '#fff7ed',
    ears: 'fox',
    tail: 'bushy',
    whiskers: true,
    hairStyle: 'none',
  },
  tabby: {
    skin: 'ink-toon',
    head: '#f59e0b',
    hair: '#f59e0b',
    top: '#fef3c7',
    bottom: '#d97706',
    shoe: '#fffbeb',
    ink: '#292018',
    accent: '#ea580c',
    muzzle: '#fffbeb',
    tailTip: '#fef3c7',
    ears: 'cat',
    tail: 'curved',
    whiskers: true,
    hairStyle: 'none',
  },
  mira: {
    skin: 'ink-toon',
    head: '#f5cfa8',
    hair: '#3b1f2b',
    top: '#e06d53',
    bottom: '#2c3e50',
    shoe: '#eab308',
    ink: '#21151c',
    accent: '#eab308',
    hairStyle: 'bob',
  },
};

/** Compute solved rig geometry in world space so props & cameras can bind to joints/hands. */
export function computeRigGeometry(pose, dims = {}) {
  const scale = pose.scale ?? 1;
  const h = 260 * scale;
  const thighLen = 51 * scale;
  const shinLen = 51 * scale;
  const torsoLen = 82 * scale;
  const upperArmLen = 45 * scale;
  const foreArmLen = 41 * scale;
  const headR = 37 * scale;

  const { sx, sy } = squashScale(pose.squash ?? 0);
  const footY = pose.y ?? 0;
  const groundHipOffset = (thighLen + shinLen - 3 * scale) * sy;
  const leanRad = ((pose.lean ?? 0) * Math.PI) / 180;

  const hip = {
    x: (pose.x ?? 0) + Math.sin(leanRad) * 10 * scale,
    y: footY - groundHipOffset + (pose.jumpY ?? 0) * scale,
  };
  const shoulder = {
    x: hip.x + Math.sin(leanRad) * torsoLen * sx,
    y: hip.y - Math.cos(leanRad) * torsoLen * sy,
  };
  const headCenter = {
    x: shoulder.x + Math.sin(leanRad + ((pose.headTilt ?? 0) * Math.PI) / 180) * (headR * 1.18),
    y: shoulder.y - Math.cos(leanRad) * (headR * 1.24),
  };

  const yaw = clamp(pose.yaw ?? 0.35, -1, 1);
  const torsoAngle = Math.atan2(shoulder.x - hip.x, -(shoulder.y - hip.y));
  const cosT = Math.cos(torsoAngle);
  const sinT = Math.sin(torsoAngle);
  const hipHalf = lerp(16, 8, Math.abs(yaw)) * scale * sx;
  const shHalf = lerp(24.0, 13.5, Math.abs(yaw)) * scale * sx;
  const shDrop = 8.5 * scale;

  const footLOff = pose.footLOffset || { x: 0, y: 0 };
  const footROff = pose.footROffset || { x: 0, y: 0 };
  const legBend = yaw >= 0 ? -1 : 1;

  const hipL = { x: hip.x - hipHalf, y: hip.y };
  const hipR = { x: hip.x + hipHalf, y: hip.y };
  const legL = solveIK2Bone(
    hipL,
    { x: (pose.x ?? 0) - hipHalf * 1.2 + footLOff.x * scale, y: footY + footLOff.y * scale },
    thighLen,
    shinLen,
    legBend
  );
  const legR = solveIK2Bone(
    hipR,
    { x: (pose.x ?? 0) + hipHalf * 1.2 + footROff.x * scale, y: footY + footROff.y * scale },
    thighLen,
    shinLen,
    legBend
  );

  const shL = {
    x: shoulder.x - cosT * shHalf - sinT * shDrop,
    y: shoulder.y - sinT * shHalf + cosT * shDrop,
  };
  const shR = {
    x: shoulder.x + cosT * shHalf - sinT * shDrop,
    y: shoulder.y + sinT * shHalf + cosT * shDrop,
  };

  const armL = pose.handLTarget
    ? solveIK2Bone(shL, pose.handLTarget, upperArmLen, foreArmLen, -1)
    : solveFK2Bone(shL, upperArmLen, foreArmLen, pose.armL || { a: 28, b: -38 });
  const armR = pose.handRTarget
    ? solveIK2Bone(shR, pose.handRTarget, upperArmLen, foreArmLen, 1)
    : solveFK2Bone(shR, upperArmLen, foreArmLen, pose.armR || { a: -38, b: -54 });

  return {
    scale, sx, sy, yaw, h, headR, torsoLen, torsoAngle,
    hip, hipL, hipR, shoulder, headCenter, shL, shR, legL, legR, armL, armR, footY,
  };
}

/** Trace a 2-segment limb with a soft quadratic fillet around the elbow/knee joint. */
function traceSmoothLimbPath(ctx, root, mid, end, filletR) {
  const dx1 = root.x - mid.x;
  const dy1 = root.y - mid.y;
  const dx2 = end.x - mid.x;
  const dy2 = end.y - mid.y;
  const len1 = Math.hypot(dx1, dy1) || 1;
  const len2 = Math.hypot(dx2, dy2) || 1;
  const r1 = Math.min(filletR, len1 * 0.42);
  const r2 = Math.min(filletR, len2 * 0.42);
  const pInX = mid.x + (dx1 / len1) * r1;
  const pInY = mid.y + (dy1 / len1) * r1;
  const pOutX = mid.x + (dx2 / len2) * r2;
  const pOutY = mid.y + (dy2 / len2) * r2;

  ctx.beginPath();
  ctx.moveTo(root.x, root.y);
  ctx.lineTo(pInX, pInY);
  ctx.quadraticCurveTo(mid.x, mid.y, pOutX, pOutY);
  ctx.lineTo(end.x, end.y);
}

/** Draw the complete articulated character with ground shadow, rim light, living motion, and acted face. */
export function drawCharacter(ctx, pose, look = CHARACTER_LOOKS.aria, opts = {}) {
  const talkAmp = clamp(pose.talkAmp ?? 0, 0, 1);
  const hasMouthLevel = pose.mouthLevel === 0 || pose.mouthLevel === 1 || pose.mouthLevel === 2;
  const mLevel = hasMouthLevel ? pose.mouthLevel : (talkAmp > 0.55 ? 2 : (talkAmp > 0.18 ? 1 : 0));
  const useLiving = pose.tSec !== undefined && !opts.staticPose;
  const t = pose.tSec ?? 0;
  const baseYaw = clamp(pose.yaw ?? 0.35, -1, 1);
  const baseArmL = pose.armL || { a: 28, b: -38 };
  const baseArmR = pose.armR || { a: -38, b: -54 };

  const livePose = { ...pose };
  if (useLiving) {
    const breath = Math.sin(t * 2.4) * 0.016 + Math.sin(t * 4.8) * 0.004;
    const speakPulse = mLevel > 0 ? Math.sin(t * 11) * 0.012 * mLevel : 0;
    livePose.squash = (pose.squash ?? 0) + breath + speakPulse;
    livePose.lean = (pose.lean ?? 0) + Math.sin(t * 1.45) * 1.3;
    livePose.headTilt = (pose.headTilt ?? 0) + Math.sin(t * 1.8 - 0.4) * 1.6 + (mLevel === 2 ? Math.sin(t * 9.0) * 1.8 : 0);
    if (!pose.handLTarget) {
      const talkL = mLevel >= 1 ? Math.sin(t * 7.5 - 0.8) * 2.8 * mLevel : 0;
      livePose.armL = {
        a: (baseArmL.a ?? 0) + Math.sin(t * 2.1 - 0.6) * 2.8 - talkL * 0.6,
        b: (baseArmL.b ?? 0) + Math.cos(t * 2.1 - 0.9) * 3.2 - talkL,
      };
    }
    if (!pose.handRTarget) {
      const talkR = mLevel >= 1 ? Math.sin(t * 7.5) * 3.2 * mLevel : 0;
      livePose.armR = {
        a: (baseArmR.a ?? 0) + Math.sin(t * 2.3 - 1.2) * 3.0 + talkR * 0.7,
        b: (baseArmR.b ?? 0) + Math.cos(t * 2.3 - 1.5) * 3.5 + talkR,
      };
    }
    if (pose.look === undefined) {
      livePose.look = baseYaw * 0.5 + Math.sin(t * 0.85) * 0.14;
    }
    livePose.sway = (pose.sway ?? 0) + Math.sin(t * 2.8 - 0.8) * 0.18;
  }

  const g = computeRigGeometry(livePose);
  const skin = opts.skin || look.skin || 'editorial';
  const isSketch = skin === 'sketch-rough';
  const isStick = skin === 'stick-expressive';
  const rimSide = opts.rimSide ?? 1; // +1 right lit rim, -1 left lit rim, 0 off
  const rimColor = opts.rimColor || '#ffd9a0';
  const sway = livePose.sway ?? 0;

  ctx.save();

  // 1. Grounded contact shadow (prevents floating!)
  const shadowW = 50 * g.scale * g.sx;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(pose.x ?? 0, g.footY + 3 * g.scale, shadowW, 10 * g.scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const farArmFirst = g.yaw >= 0;
  const isHoodieLook = Boolean(look.hoodie || look.hoodieBadge) && skin === 'ink-toon' && !look.ears;
  const filletR = (isHoodieLook ? 14 : 10) * g.scale;
  const drawLimb = (root, limb, color, width, isArm = false, handMode = 'open', side = 1) => {
    if (isSketch) {
      drawRoughPath(ctx, [root, limb.mid, limb.end], {
        stroke: look.ink,
        lineWidth: width,
        seed: isArm ? 21 : 31,
        roughness: 1.5,
      });
    } else {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Outline pass for ink-toon & light stick-expressive styles (skip double outline when limb itself is dark ink)
      const isDarkStickLimb = isStick && color.toLowerCase() === look.ink.toLowerCase();
      if (skin === 'ink-toon' || (isStick && !isDarkStickLimb)) {
        ctx.strokeStyle = look.ink;
        ctx.lineWidth = width + (isStick ? 4.2 : 5.4) * g.scale;
        traceSmoothLimbPath(ctx, root, limb.mid, limb.end, filletR);
        ctx.stroke();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      traceSmoothLimbPath(ctx, root, limb.mid, limb.end, filletR);
      ctx.stroke();
      // Ribbed hoodie sleeve cuff near wrist
      if (isArm && isHoodieLook) {
        const foreAng = Math.atan2(limb.end.y - limb.mid.y, limb.end.x - limb.mid.x);
        const cuffX = limb.end.x - Math.cos(foreAng) * 5.8 * g.scale;
        const cuffY = limb.end.y - Math.sin(foreAng) * 5.8 * g.scale;
        ctx.save();
        ctx.translate(cuffX, cuffY);
        ctx.rotate(foreAng);
        ctx.fillStyle = shadeHex(color, -22);
        ctx.strokeStyle = look.ink;
        ctx.lineWidth = 2.1 * g.scale;
        ctx.beginPath();
        ctx.roundRect(-3.8 * g.scale, -(width * 0.56), 7.6 * g.scale, width * 1.12, 2.8 * g.scale);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    if (isArm) {
      drawHand(ctx, limb.end, limb.mid, handMode, look, g.scale, skin, side);
    } else {
      drawShoe(ctx, limb.end, g.yaw, look, g.scale, skin);
    }
  };

  const legW = (isStick ? 7.8 : (isHoodieLook ? 15.5 : 14)) * g.scale;
  const armW = (isStick ? 6.6 : (isHoodieLook ? 13.5 : 11)) * g.scale;

  // Far arm behind torso
  if (farArmFirst) {
    drawLimb(g.shL, g.armL, shadeHex(look.top, -14), armW, true, pose.handL || 'rest', -1);
  } else {
    drawLimb(g.shR, g.armR, shadeHex(look.top, -14), armW, true, pose.handR || 'open', 1);
  }

  // Animal tail behind hips/legs with secondary lag
  if (look.tail) {
    drawAnimalTail(ctx, g, livePose, look);
  }

  // Legs (matched strictly to computeRigGeometry hipL/hipR so thighs never cross when yaw < 0)
  if (farArmFirst) {
    drawLimb(g.hipL, g.legL, shadeHex(look.bottom, -12), legW, false, 'rest', -1);
    drawLimb(g.hipR, g.legR, look.bottom, legW, false, 'rest', 1);
  } else {
    drawLimb(g.hipR, g.legR, shadeHex(look.bottom, -12), legW, false, 'rest', 1);
    drawLimb(g.hipL, g.legL, look.bottom, legW, false, 'rest', -1);
  }

  // Neck + Torso: seamless single-layer ink silhouette under inner fill for stick-expressive
  if (isStick) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const midSpineX = (g.hip.x + g.shoulder.x) * 0.5 - ((pose.lean ?? 0) * 0.35) * g.scale;
    const midSpineY = (g.hip.y + g.shoulder.y) * 0.5;
    const drawStickBody = (strokeStyle, extraW) => {
      ctx.strokeStyle = strokeStyle;
      // Neck
      ctx.lineWidth = (5.5 + extraW) * g.scale * g.sx;
      ctx.beginPath();
      ctx.moveTo(g.shoulder.x, g.shoulder.y + 6 * g.scale);
      ctx.lineTo(g.headCenter.x, g.headCenter.y + g.headR * 0.55);
      ctx.stroke();
      // Curved Spine
      ctx.lineWidth = (9.2 + extraW) * g.scale * g.sx;
      ctx.beginPath();
      ctx.moveTo(g.hip.x, g.hip.y + 1 * g.scale);
      ctx.quadraticCurveTo(midSpineX, midSpineY, g.shoulder.x, g.shoulder.y + 6 * g.scale);
      ctx.stroke();
      // Collar crossbar connecting shoulders
      ctx.lineWidth = (6.2 + extraW) * g.scale;
      ctx.beginPath();
      ctx.moveTo(g.shL.x, g.shL.y);
      ctx.lineTo(g.shR.x, g.shR.y);
      ctx.stroke();
    };
    const isDarkStick = look.top.toLowerCase() === look.ink.toLowerCase();
    drawStickBody(look.ink, isDarkStick ? 1.0 : 4.4);
    if (!isDarkStick) drawStickBody(look.top, 0);
    ctx.restore();
  } else {
    // Neck connecting shoulder & head cleanly (prevents floating head gap)
    ctx.save();
    ctx.strokeStyle = shadeHex(look.head, -14);
    ctx.lineWidth = 14 * g.scale * g.sx;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(g.shoulder.x, g.shoulder.y + 4 * g.scale);
    ctx.lineTo(g.headCenter.x, g.headCenter.y + g.headR * 0.55);
    ctx.stroke();
    ctx.restore();

    const torsoTopW = lerp(24, 14, Math.abs(g.yaw)) * g.scale * g.sx;
    const torsoBotW = lerp(20, 13, Math.abs(g.yaw)) * g.scale * g.sx;
    const torsoAngle = Math.atan2(g.shoulder.x - g.hip.x, -(g.shoulder.y - g.hip.y));
    const isHoodie = Boolean(look.hoodie || look.hoodieBadge);
    const torsoMidX = (g.shoulder.x + g.hip.x) * 0.5;
    const torsoMidY = (g.shoulder.y + g.hip.y) * 0.5;

    if (isHoodieLook) {
      // Relaxed, organic hoodie silhouette in torso-aligned local space
      const topW = lerp(25.5, 14.5, Math.abs(g.yaw)) * g.scale * g.sx;
      const midW = lerp(25.0, 15.0, Math.abs(g.yaw)) * g.scale * g.sx;
      const botW = lerp(21.5, 13.5, Math.abs(g.yaw)) * g.scale * g.sx;
      const halfH = g.torsoLen * 0.5;
      const yawShiftX = g.yaw * topW * 0.16;

      const traceHoodieTorso = () => {
        ctx.beginPath();
        // Left sloped shoulder curving softly across collar crown to right shoulder
        ctx.moveTo(-topW, -halfH + 4 * g.scale);
        ctx.bezierCurveTo(
          -topW * 0.72, -halfH - 5.5 * g.scale,
          topW * 0.72, -halfH - 5.5 * g.scale,
          topW, -halfH + 4 * g.scale
        );
        // Right softly billowing fleece side to tucked waist corner
        ctx.bezierCurveTo(
          topW + 4.5 * g.scale, -halfH * 0.15,
          midW + 2.5 * g.scale, halfH * 0.42,
          botW, halfH + 3 * g.scale
        );
        // Gently curved bottom hem (never a flat ruler line)
        ctx.quadraticCurveTo(0, halfH + 8.5 * g.scale, -botW, halfH + 3 * g.scale);
        // Left softly billowing fleece side back up to shoulder
        ctx.bezierCurveTo(
          -midW - 2.5 * g.scale, halfH * 0.42,
          -topW - 4.5 * g.scale, -halfH * 0.15,
          -topW, -halfH + 4 * g.scale
        );
        ctx.closePath();
      };

      // Soft bunched back hood drape resting behind upper shoulders (moves with torsoAngle)
      ctx.save();
      ctx.translate(g.shoulder.x, g.shoulder.y + 1.5 * g.scale);
      ctx.rotate(torsoAngle);
      ctx.fillStyle = shadeHex(look.top, -24);
      ctx.strokeStyle = look.ink;
      ctx.lineWidth = 3.0 * g.scale;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-topW * 0.88, 6 * g.scale);
      ctx.bezierCurveTo(
        -topW * 0.96, -12 * g.scale,
        -topW * 0.34 - g.yaw * 4 * g.scale, -17 * g.scale,
        -g.yaw * 2.5 * g.scale, -13.5 * g.scale
      );
      ctx.bezierCurveTo(
        topW * 0.38 - g.yaw * 4 * g.scale, -17 * g.scale,
        topW * 0.96, -11.5 * g.scale,
        topW * 0.88, 6 * g.scale
      );
      ctx.quadraticCurveTo(0, 12 * g.scale, -topW * 0.88, 6 * g.scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Single soft inner hood fold crease
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 1.6 * g.scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-topW * 0.56, -4.5 * g.scale);
      ctx.quadraticCurveTo(-g.yaw * 3 * g.scale, -9.5 * g.scale, topW * 0.48, -3.5 * g.scale);
      ctx.stroke();
      ctx.restore();

      // Main hoodie torso with clipped fleece shading, curved hem, pocket & left-chest monogram
      ctx.save();
      ctx.translate(torsoMidX, torsoMidY);
      ctx.rotate(torsoAngle);

      traceHoodieTorso();
      ctx.fillStyle = look.top;
      ctx.fill();

      ctx.save();
      traceHoodieTorso();
      ctx.clip();

      // Soft ambient fleece sheen from upper lit side
      const litSide = rimSide === -1 ? -1 : 1;
      const sheen = ctx.createLinearGradient(litSide * topW, -halfH, -litSide * topW, halfH);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.11)');
      sheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.0)');
      sheen.addColorStop(1, 'rgba(15, 23, 42, 0.08)');
      ctx.fillStyle = sheen;
      ctx.fillRect(-topW - 16 * g.scale, -halfH - 12 * g.scale, (topW + 16 * g.scale) * 2, (halfH + 14 * g.scale) * 2);

      // Curved organic cel-shade shadow crescent along far side of torso
      const shadeSide = g.yaw >= 0 ? -1 : 1;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.19)';
      ctx.beginPath();
      if (shadeSide < 0) {
        ctx.moveTo(-topW - 14 * g.scale, -halfH - 10 * g.scale);
        ctx.lineTo(-topW * 0.34, -halfH - 10 * g.scale);
        ctx.bezierCurveTo(
          -topW * 0.56, -halfH * 0.1,
          -midW * 0.52, halfH * 0.45,
          -botW * 0.18, halfH + 14 * g.scale
        );
        ctx.lineTo(-botW - 14 * g.scale, halfH + 14 * g.scale);
      } else {
        ctx.moveTo(topW + 14 * g.scale, -halfH - 10 * g.scale);
        ctx.lineTo(topW * 0.34, -halfH - 10 * g.scale);
        ctx.bezierCurveTo(
          topW * 0.56, -halfH * 0.1,
          midW * 0.52, halfH * 0.45,
          botW * 0.18, halfH + 14 * g.scale
        );
        ctx.lineTo(botW + 14 * g.scale, halfH + 14 * g.scale);
      }
      ctx.closePath();
      ctx.fill();

      // Soft curved inner rim highlight along lit fabric edge (no rigid straight external line)
      if (rimSide !== 0) {
        ctx.save();
        ctx.strokeStyle = rimColor;
        ctx.globalAlpha = 0.32;
        ctx.lineWidth = 2.8 * g.scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rimSide * (topW - 2.2 * g.scale), -halfH + 8 * g.scale);
        ctx.bezierCurveTo(
          rimSide * (topW + 1.8 * g.scale), -halfH * 0.15,
          rimSide * (midW - 0.5 * g.scale), halfH * 0.42,
          rimSide * (botW - 2.0 * g.scale), halfH + 1 * g.scale
        );
        ctx.stroke();
        ctx.restore();
      }

      // Ribbed bottom waistband hem (curved smoothly with bottom torso arc)
      const hemTopY = halfH - 6.5 * g.scale;
      ctx.fillStyle = shadeHex(look.top, -18);
      ctx.beginPath();
      ctx.moveTo(-botW - 14 * g.scale, hemTopY);
      ctx.quadraticCurveTo(0, hemTopY + 5.2 * g.scale, botW + 14 * g.scale, hemTopY);
      ctx.lineTo(botW + 14 * g.scale, halfH + 16 * g.scale);
      ctx.lineTo(-botW - 14 * g.scale, halfH + 16 * g.scale);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.lineWidth = 1.5 * g.scale;
      ctx.beginPath();
      ctx.moveTo(-botW - 10 * g.scale, hemTopY);
      ctx.quadraticCurveTo(0, hemTopY + 5.2 * g.scale, botW + 10 * g.scale, hemTopY);
      ctx.stroke();
      // Subtle vertical rib stitch ticks
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = 1.2 * g.scale;
      for (const rf of [-0.6, -0.22, 0.18, 0.58]) {
        const rx = yawShiftX * 0.4 + rf * botW;
        const ry0 = hemTopY + (1 - rf * rf) * 3.4 * g.scale + 1.5 * g.scale;
        ctx.beginPath();
        ctx.moveTo(rx, ry0);
        ctx.lineTo(rx * 0.96, ry0 + 7.5 * g.scale);
        ctx.stroke();
      }

      // Front kangaroo pocket blended naturally into fleece (recessed side openings, subtle stitch)
      const pkTopY = hemTopY - 19 * g.scale;
      const pkBotW = botW * 0.64;
      const pkTopW = botW * 0.46;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.13)';
      ctx.beginPath();
      ctx.moveTo(yawShiftX - pkBotW, hemTopY + 1.2 * g.scale);
      ctx.quadraticCurveTo(yawShiftX - pkBotW * 0.92, pkTopY + 8 * g.scale, yawShiftX - pkTopW, pkTopY + 2 * g.scale);
      ctx.quadraticCurveTo(yawShiftX, pkTopY - 2.5 * g.scale, yawShiftX + pkTopW, pkTopY + 2 * g.scale);
      ctx.quadraticCurveTo(yawShiftX + pkBotW * 0.92, pkTopY + 8 * g.scale, yawShiftX + pkBotW, hemTopY + 1.2 * g.scale);
      ctx.quadraticCurveTo(yawShiftX, hemTopY + 4.8 * g.scale, yawShiftX - pkBotW, hemTopY + 1.2 * g.scale);
      ctx.closePath();
      ctx.fill();
      // Subtle top seam & recessed curved entry shadows
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.lineWidth = 1.4 * g.scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(yawShiftX - pkTopW, pkTopY + 2 * g.scale);
      ctx.quadraticCurveTo(yawShiftX, pkTopY - 2.5 * g.scale, yawShiftX + pkTopW, pkTopY + 2 * g.scale);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.30)';
      ctx.lineWidth = 2.0 * g.scale;
      ctx.beginPath();
      ctx.moveTo(yawShiftX - pkTopW, pkTopY + 3.5 * g.scale);
      ctx.quadraticCurveTo(yawShiftX - pkBotW * 0.95, pkTopY + 9 * g.scale, yawShiftX - pkBotW, hemTopY - 0.5 * g.scale);
      ctx.moveTo(yawShiftX + pkTopW, pkTopY + 3.5 * g.scale);
      ctx.quadraticCurveTo(yawShiftX + pkBotW * 0.95, pkTopY + 9 * g.scale, yawShiftX + pkBotW, hemTopY - 0.5 * g.scale);
      ctx.stroke();

      // Single organic diagonal compression crease following lean direction
      const bendDir = (pose.lean ?? 0) >= 0 ? 1 : -1;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.17)';
      ctx.lineWidth = 1.4 * g.scale;
      ctx.beginPath();
      ctx.moveTo(bendDir * topW * 0.26 + yawShiftX * 0.4, pkTopY - 9 * g.scale);
      ctx.quadraticCurveTo(bendDir * topW * 0.54, pkTopY - 4 * g.scale, bendDir * botW * 0.72, pkTopY - 12 * g.scale);
      ctx.stroke();

      // Subtle small left-chest tonal screen-print (clear of drawstrings, foreshortened with torso)
      const printText = look.shirtPrint ?? look.hoodieBadge;
      if (printText) {
        const chestX = clamp(yawShiftX + topW * 0.44, -topW * 0.42, topW * 0.56);
        const chestY = -halfH + 29 * g.scale;
        ctx.save();
        ctx.translate(chestX, chestY);
        ctx.scale(lerp(1.0, 0.70, Math.abs(g.yaw)) * g.sx, 1);
        ctx.font = `800 ${Math.max(8, Math.round(8.8 * g.scale))}px "Bricolage Grotesque", Inter, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
        ctx.fillText(printText, 0, 1.0 * g.scale);
        ctx.fillStyle = 'rgba(233, 213, 255, 0.54)';
        ctx.fillText(printText, 0, 0);
        ctx.restore();
      }

      ctx.restore();

      // Outer hoodie outline
      traceHoodieTorso();
      ctx.strokeStyle = look.ink;
      ctx.lineWidth = 3.6 * g.scale;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Soft overlapping hoodie collar wrap at neckline
      const colY = -halfH + 1.5 * g.scale;
      ctx.fillStyle = shadeHex(look.top, -10);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.36)';
      ctx.lineWidth = 1.9 * g.scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-topW * 0.48, colY - 1 * g.scale);
      ctx.quadraticCurveTo(yawShiftX * 0.65, colY + 13 * g.scale, topW * 0.48, colY - 1 * g.scale);
      ctx.quadraticCurveTo(yawShiftX * 0.5, colY + 6.5 * g.scale, -topW * 0.48, colY - 1 * g.scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Short soft cotton drawstrings emerging cleanly from collar eyelets (clear of left-chest ZR)
      const eyeletY = colY + 6.5 * g.scale;
      const cordColor = look.accent || '#e9d5ff';
      for (const sgn of [-1, 1]) {
        const sx0 = yawShiftX * 0.5 + sgn * 4.5 * g.scale;
        const len = (sgn === 1 ? 13.0 : 11.2) * g.scale;
        const cx1 = sx0 + sway * 3.4 * g.scale - sgn * 1.1 * g.scale;
        const cy1 = eyeletY + len * 0.52;
        const ex = sx0 + sway * 6.8 * g.scale - sgn * 1.8 * g.scale;
        const ey = eyeletY + len;
        // Eyelet dot
        ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.beginPath();
        ctx.arc(sx0, eyeletY, 1.3 * g.scale, 0, Math.PI * 2);
        ctx.fill();
        // Soft shadow behind cord
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.lineWidth = 2.6 * g.scale;
        ctx.beginPath();
        ctx.moveTo(sx0, eyeletY + 0.8 * g.scale);
        ctx.quadraticCurveTo(cx1, cy1 + 0.8 * g.scale, ex, ey + 0.8 * g.scale);
        ctx.stroke();
        // Cotton cord
        ctx.strokeStyle = cordColor;
        ctx.lineWidth = 1.8 * g.scale;
        ctx.beginPath();
        ctx.moveTo(sx0, eyeletY);
        ctx.quadraticCurveTo(cx1, cy1, ex, ey);
        ctx.stroke();
        // Tiny dipped aglet tip
        ctx.fillStyle = shadeHex(cordColor, -26);
        ctx.beginPath();
        ctx.roundRect(ex - 1.1 * g.scale, ey - 1.2 * g.scale, 2.2 * g.scale, 3.2 * g.scale, 0.9 * g.scale);
        ctx.fill();
      }

      ctx.restore();
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(g.shoulder.x - torsoTopW, g.shoulder.y + 3 * g.scale);
      ctx.quadraticCurveTo(g.shoulder.x, g.shoulder.y - 6 * g.scale, g.shoulder.x + torsoTopW, g.shoulder.y + 3 * g.scale);
      ctx.quadraticCurveTo(g.hip.x + torsoBotW * 1.1, (g.shoulder.y + g.hip.y) * 0.5, g.hip.x + torsoBotW, g.hip.y + 8 * g.scale);
      ctx.lineTo(g.hip.x - torsoBotW, g.hip.y + 8 * g.scale);
      ctx.quadraticCurveTo(g.hip.x - torsoBotW * 1.1, (g.shoulder.y + g.hip.y) * 0.5, g.shoulder.x - torsoTopW, g.shoulder.y + 3 * g.scale);
      ctx.closePath();
      ctx.fillStyle = look.top;
      ctx.fill();

      // Subtle cel-shade shadow crescent along far side of torso
      if (skin === 'ink-toon' && !look.ears) {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
        const shadeSide = g.yaw >= 0 ? -1 : 1;
        ctx.save();
        ctx.translate(torsoMidX, torsoMidY);
        ctx.rotate(torsoAngle);
        ctx.fillRect(
          shadeSide < 0 ? -torsoTopW - 14 * g.scale : torsoTopW * 0.30,
          -g.torsoLen * 0.72,
          torsoTopW * 0.92,
          g.torsoLen * 1.5
        );
        ctx.restore();
        ctx.restore();
        ctx.strokeStyle = look.ink;
        ctx.lineWidth = 4.0 * g.scale;
        ctx.stroke();
      } else if (isSketch) {
        ctx.strokeStyle = look.ink;
        ctx.lineWidth = 3.2 * g.scale;
        ctx.stroke();
      }
      // Animal cream belly bib OR human silhouette rim highlight
      if (look.ears && look.muzzle) {
        ctx.fillStyle = look.muzzle;
        ctx.beginPath();
        const bellyCx = torsoMidX + g.yaw * torsoTopW * 0.25;
        const bellyCy = torsoMidY + 4 * g.scale;
        ctx.ellipse(bellyCx, bellyCy, torsoTopW * 0.52, g.torsoLen * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (rimSide !== 0) {
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = 3 * g.scale;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        const rxS = g.shoulder.x + rimSide * (torsoTopW - 2 * g.scale);
        const rxH = g.hip.x + rimSide * (torsoBotW - 2 * g.scale);
        ctx.moveTo(rxS, g.shoulder.y + 4 * g.scale);
        ctx.lineTo(rxH, g.hip.y + 2 * g.scale);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  }

  // Secondary overlapping scarf tail lagging behind motion (non-hoodie human outfits)
  if (look.accent && !look.ears && !isHoodieLook) {
    ctx.save();
    ctx.strokeStyle = look.accent;
    ctx.lineWidth = 5 * g.scale;
    ctx.lineCap = 'round';
    const tailX = g.shoulder.x - g.yaw * 10 * g.scale + sway * 18 * g.scale;
    ctx.beginPath();
    ctx.moveTo(g.shoulder.x, g.shoulder.y + 6 * g.scale);
    ctx.quadraticCurveTo(
      g.shoulder.x + sway * 10 * g.scale,
      g.shoulder.y + 24 * g.scale,
      tailX,
      g.shoulder.y + 38 * g.scale
    );
    ctx.stroke();
    ctx.restore();
  }

  // Head + Hair + Expressive Face
  drawHeadAndFace(ctx, g, livePose, look, skin, rimSide, rimColor, mLevel);

  // Near arm in front of torso (OPPOSITE of far arm; + seamless shoulder-cap fabric blend for hoodies)
  const nearSh = farArmFirst ? g.shR : g.shL;
  const nearArm = farArmFirst ? g.armR : g.armL;
  const nearHand = farArmFirst ? (pose.handR || 'open') : (pose.handL || 'rest');
  const nearSide = farArmFirst ? 1 : -1;
  drawLimb(nearSh, nearArm, look.top, armW, true, nearHand, nearSide);
  if (isHoodieLook) {
    const dirX = nearSide;
    const upperAng = Math.atan2(nearArm.mid.y - nearSh.y, nearArm.mid.x - nearSh.x);
    ctx.save();
    // Smooth shoulder cap patch removes the dark seam ring slicing across chest-to-sleeve
    ctx.fillStyle = look.top;
    ctx.beginPath();
    ctx.arc(nearSh.x - dirX * 2.4 * g.scale, nearSh.y + 0.4 * g.scale, armW * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(
      nearSh.x + Math.cos(upperAng) * 3.8 * g.scale,
      nearSh.y + Math.sin(upperAng) * 3.8 * g.scale,
      armW * 0.48,
      0,
      Math.PI * 2
    );
    ctx.fill();
    // Subtle curved armpit cloth-fold crease tucked under shoulder
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.lineWidth = 1.8 * g.scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(nearSh.x - dirX * 5.2 * g.scale, nearSh.y + armW * 0.66);
    ctx.quadraticCurveTo(nearSh.x - dirX * 1.4 * g.scale, nearSh.y + armW * 0.40, nearSh.x + dirX * 2.4 * g.scale, nearSh.y + armW * 0.62);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  return g;
}

function drawAnimalTail(ctx, g, pose, look) {
  const dir = g.yaw >= 0 ? -1 : 1;
  const sway = (pose.sway ?? 0) * 18 + Math.sin((pose.tSec ?? pose.jumpY ?? 0) * 3.4) * 8;
  const s = g.scale;
  const baseX = g.hip.x + dir * 10 * s;
  const baseY = g.hip.y + 4 * s;
  const tipX = baseX + dir * (look.tail === 'bushy' ? 62 : 52) * s + sway * s;
  const tipY = baseY - (look.tail === 'bushy' ? 42 : 50) * s;
  const midX = (baseX + tipX) * 0.5 + dir * 14 * s;
  const midY = baseY + 12 * s;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = look.ink;
  ctx.lineWidth = (look.tail === 'bushy' ? 28 : 16) * s;
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();

  ctx.strokeStyle = look.head;
  ctx.lineWidth = (look.tail === 'bushy' ? 21 : 10) * s;
  ctx.stroke();

  if (look.tailTip) {
    ctx.fillStyle = look.tailTip;
    ctx.beginPath();
    ctx.arc(tipX, tipY, (look.tail === 'bushy' ? 11 : 6) * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHeadAndFace(ctx, g, pose, look, skin, rimSide, rimColor, mLevelOverride = null) {
  const { headCenter, headR, sx, sy, yaw, scale } = g;
  const rx = headR * lerp(1.0, 0.9, Math.abs(yaw)) * sx;
  const ry = headR * 0.94 * sy;
  const headRot = ((pose.headTilt ?? 0) * Math.PI) / 180;

  ctx.save();
  ctx.translate(headCenter.x, headCenter.y);
  ctx.rotate(headRot);

  // Back hair silhouette behind head for appealing bob/character shape
  if (look.hairStyle === 'bob') {
    ctx.fillStyle = shadeHex(look.hair, -10);
    ctx.beginPath();
    ctx.ellipse(-yaw * rx * 0.22, ry * 0.12, rx * 1.08, ry * 1.06, 0, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
  }

  // Head silhouette (bean-shaped appeal; larger storyteller head for ink-toon)
  const headScale = skin === 'ink-toon' ? 1.22 : (skin === 'stick-expressive' ? 1.12 : 1.0);
  const hrx = rx * headScale;
  const hry = ry * headScale;

  // Visible inked side ear on the back edge for human ink-toon characters
  if (!look.ears && skin === 'ink-toon') {
    const earSide = yaw >= 0 ? -1 : 1;
    const earX = earSide * hrx * 0.92;
    const earY = hry * 0.08;
    ctx.fillStyle = shadeHex(look.head, -10);
    ctx.strokeStyle = look.ink;
    ctx.lineWidth = 3.2 * scale;
    ctx.beginPath();
    ctx.ellipse(earX, earY, 8 * scale, 10.5 * scale, earSide * -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Animal pointed ears behind head edge (inherits head tilt & depth yaw)
  if (look.ears) {
    const earH = (look.ears === 'fox' ? 0.96 : 0.78) * hry;
    const earW = (look.ears === 'fox' ? 0.38 : 0.34) * hrx;
    [-1, 1].forEach((side) => {
      const ex = side * hrx * 0.56 + yaw * hrx * 0.12;
      const ey = -hry * 0.72;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(side * 0.26);
      ctx.beginPath();
      ctx.moveTo(-earW, hry * 0.24);
      ctx.lineTo(0, -earH);
      ctx.lineTo(earW, hry * 0.24);
      ctx.closePath();
      ctx.fillStyle = look.head;
      ctx.fill();
      ctx.strokeStyle = look.ink;
      ctx.lineWidth = 3.2 * scale;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-earW * 0.52, hry * 0.14);
      ctx.lineTo(0, -earH * 0.62);
      ctx.lineTo(earW * 0.52, hry * 0.14);
      ctx.closePath();
      ctx.fillStyle = look.accent || look.muzzle || '#fed7aa';
      ctx.fill();
      ctx.restore();
    });
  }

  if (skin === 'sketch-rough') {
    drawRoughEllipse(ctx, 0, 0, hrx * 2, hry * 2, {
      fill: look.head,
      stroke: look.ink,
      lineWidth: 3 * scale,
      seed: 109,
    });
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 0, hrx, hry, 0, 0, Math.PI * 2);
    ctx.fillStyle = look.head;
    ctx.fill();

    // Clipped inner cheek cel-shade & elliptical rim highlight (never floats under chin during squash)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, hrx, hry, 0, 0, Math.PI * 2);
    ctx.clip();
    if (skin === 'ink-toon' && !look.ears) {
      const shadeSide = yaw >= 0 ? -1 : 1;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
      ctx.beginPath();
      ctx.ellipse(shadeSide * hrx * 0.92, hry * 0.14, hrx * 0.56, hry * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (rimSide !== 0) {
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 2.6 * scale;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.52;
      ctx.beginPath();
      if (rimSide > 0) {
        ctx.ellipse(0, 0, Math.max(1, hrx - 2.4 * scale), Math.max(1, hry - 2.4 * scale), 0, -Math.PI * 0.32, Math.PI * 0.32);
      } else {
        ctx.ellipse(0, 0, Math.max(1, hrx - 2.4 * scale), Math.max(1, hry - 2.4 * scale), 0, Math.PI * 0.68, Math.PI * 1.32);
      }
      ctx.stroke();
    }
    ctx.restore();

    if (skin === 'ink-toon' || skin === 'stick-expressive') {
      ctx.beginPath();
      ctx.ellipse(0, 0, hrx, hry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = look.ink;
      ctx.lineWidth = (skin === 'stick-expressive' ? 3.4 : 3.8) * scale;
      ctx.stroke();
    }
  }

  // Front hair bangs / tuft / spiky (skipped when hairStyle === 'none' for clean stick-expressive silhouette)
  if (look.hairStyle !== 'none') {
    const hairBounce = clamp((pose.sway ?? 0) * 2.2 - (pose.jumpY ?? 0) * 0.08, -4.5, 4.5) * scale;
    ctx.fillStyle = look.hair;
    ctx.beginPath();
    if (look.hairStyle === 'spiky') {
      ctx.moveTo(-hrx * 1.04, -hry * 0.02);
      ctx.quadraticCurveTo(-hrx * 1.08, -hry * 0.95, -hrx * 0.45, -hry * 1.08);
      ctx.lineTo(-hrx * 0.12 + hairBounce, -hry * 1.34);
      ctx.lineTo(hrx * 0.18 + hairBounce * 0.5, -hry * 1.04);
      ctx.lineTo(hrx * 0.58 + hairBounce * 0.9, -hry * 1.26);
      ctx.lineTo(hrx * 0.72, -hry * 0.88);
      ctx.quadraticCurveTo(hrx * 1.08, -hry * 0.62, hrx * 1.02, -hry * 0.12);
      ctx.quadraticCurveTo(hrx * 0.62, -hry * 0.48, hrx * 0.25, -hry * 0.34);
      ctx.quadraticCurveTo(0, -hry * 0.62, -hrx * 0.36, -hry * 0.32);
      ctx.quadraticCurveTo(-hrx * 0.72, -hry * 0.44, -hrx * 1.04, -hry * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = look.ink;
      ctx.lineWidth = 2.6 * scale;
      ctx.lineJoin = 'round';
      ctx.stroke();
      // Crisp outer violet-tinted crown rim so spiky hair separates cleanly from dark rooms
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
      ctx.lineWidth = 2.4 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-hrx * 0.94, -hry * 0.44);
      ctx.quadraticCurveTo(-hrx * 0.82, -hry * 0.92, -hrx * 0.45, -hry * 1.08);
      ctx.lineTo(-hrx * 0.12 + hairBounce, -hry * 1.34);
      ctx.lineTo(hrx * 0.18 + hairBounce * 0.5, -hry * 1.04);
      ctx.lineTo(hrx * 0.58 + hairBounce * 0.9, -hry * 1.26);
      ctx.lineTo(hrx * 0.72, -hry * 0.88);
      ctx.quadraticCurveTo(hrx * 0.98, -hry * 0.64, hrx * 0.98, -hry * 0.28);
      ctx.stroke();
      // Subtle stylized inner hair highlight streak
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.44)';
      ctx.lineWidth = 3.0 * scale;
      ctx.beginPath();
      ctx.moveTo(-hrx * 0.52, -hry * 0.74);
      ctx.quadraticCurveTo(-hrx * 0.1, -hry * 0.94, hrx * 0.34, -hry * 0.78);
      ctx.stroke();
    } else if (look.hairStyle === 'tuft') {
      ctx.arc(0, -hry * 0.18, hrx * 1.03, Math.PI * 1.05, Math.PI * 1.98);
      ctx.quadraticCurveTo(hrx * 0.25, -hry * 1.35, -hrx * 0.2, -hry * 0.92);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.arc(0, -hry * 0.18, hrx * 1.05, Math.PI * 0.95, Math.PI * 2.05);
      ctx.quadraticCurveTo(hrx * 0.35, -hry * 0.28, -hrx * 0.15, -hry * 0.56);
      ctx.quadraticCurveTo(-hrx * 0.65, -hry * 0.22, -hrx * 1.04, -hry * 0.10);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Face features shift cleanly with yaw
  const faceX = yaw * rx * 0.34;
  if (look.muzzle) {
    ctx.fillStyle = look.muzzle;
    ctx.beginPath();
    ctx.ellipse(faceX, hry * 0.38, hrx * 0.62, hry * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cute animal nose
    ctx.fillStyle = look.ink;
    ctx.beginPath();
    ctx.moveTo(faceX - 4.5 * scale, ry * 0.11);
    ctx.lineTo(faceX + 4.5 * scale, ry * 0.11);
    ctx.lineTo(faceX, ry * 0.22);
    ctx.closePath();
    ctx.fill();
    if (look.whiskers) {
      ctx.strokeStyle = look.ink;
      ctx.lineWidth = 1.6 * scale;
      ctx.globalAlpha = 0.55;
      [-1, 1].forEach((side) => {
        for (const dy of [-2, 4]) {
          ctx.beginPath();
          ctx.moveTo(faceX + side * hrx * 0.42, ry * 0.28 + dy * scale);
          ctx.lineTo(faceX + side * hrx * 0.98, ry * 0.22 + dy * 1.8 * scale);
          ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;
    }
  }
  const eyeSpread = hrx * 0.33 * lerp(1, 0.72, Math.abs(yaw));
  const eyeY = -hry * 0.03;
  const expr = pose.expr || 'neutral';
  const blink = clamp(pose.blink ?? 0);
  const talkAmp = clamp(pose.talkAmp ?? 0, 0, 1);
  const isToonEyes = skin === 'ink-toon' || skin === 'stick-expressive';
  const lookX = clamp(pose.look ?? yaw * 0.5, -1, 1) * (isToonEyes ? 4.2 : 3.5) * scale;

  const hasMouthLevel = pose.mouthLevel === 0 || pose.mouthLevel === 1 || pose.mouthLevel === 2;
  const mLevel = mLevelOverride !== null
    ? mLevelOverride
    : (hasMouthLevel ? pose.mouthLevel : (talkAmp > 0.55 ? 2 : (talkAmp > 0.18 ? 1 : 0)));

  // Subtle rosy cheek blush for warm cartoon appeal (slightly lifted when happy/relieved/idea)
  if ((look.blush || skin === 'ink-toon') && !look.muzzle) {
    const cheerLift = (expr === 'happy' || expr === 'idea' || expr === 'relieved' || expr === 'laugh') ? -2.2 * scale : 0;
    ctx.save();
    ctx.fillStyle = cheerLift < 0 ? 'rgba(244, 114, 182, 0.30)' : 'rgba(244, 114, 182, 0.24)';
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.ellipse(faceX + side * eyeSpread * 1.28, eyeY + hry * 0.30 + cheerLift, 8.8 * scale, 5.0 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // Subtle 3/4 cartoon nose shadow hint so head turn reads instantly
  if (!look.muzzle && skin === 'ink-toon') {
    const noseX = faceX + yaw * 3.5 * scale;
    const noseY = eyeY + hry * 0.22;
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.lineWidth = 2.0 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(noseX - (yaw >= 0 ? 1.2 : -1.2) * scale, noseY - 2.6 * scale);
    ctx.quadraticCurveTo(noseX + (yaw >= 0 ? 2.4 : -2.4) * scale, noseY + 0.2 * scale, noseX, noseY + 2.4 * scale);
    ctx.stroke();
    ctx.restore();
  }

  // Expressive Eyes + Curved Brows (subtle emphatic brow lift on wide-open speech)
  const speakBrowLift = mLevel === 2 ? -1.6 * scale : 0;
  [-1, 1].forEach((side) => {
    const ex = faceX + side * eyeSpread;
    const ey = eyeY;
    const jx = expr === 'panicked' ? Math.sin((pose.tSec ?? 0) * 32 + side) * 1.4 * scale : 0;

    // Curved Brow
    ctx.strokeStyle = look.ink;
    ctx.lineWidth = (isToonEyes ? 3.3 : 2.8) * scale;
    ctx.lineCap = 'round';
    let browOffY = (isToonEyes ? -16 : -12) * scale + speakBrowLift;
    let browTilt = 0;
    let browArch = -2.2 * scale;
    if (expr === 'shocked' || expr === 'curious' || expr === 'idea' || expr === 'panicked') {
      browOffY -= 4 * scale;
      browArch = -4.2 * scale;
    }
    if (expr === 'determined' || expr === 'focused') {
      browOffY += 2 * scale;
      browTilt = -side * 4.5 * scale;
      browArch = 0.8 * scale;
    }
    if (expr === 'worried' || expr === 'oops' || expr === 'panicked') {
      browTilt = side * 5 * scale;
      browArch = -1.8 * scale;
    }
    if (expr === 'skeptical' && side === 1) {
      browOffY -= 4.5 * scale;
      browArch = -3.8 * scale;
    }
    if (expr === 'zoned_out') {
      browOffY += 2 * scale;
      browTilt = side * 1.5 * scale;
      browArch = 0.5 * scale;
    }

    const bw = (isToonEyes ? 8.2 : 6) * scale;
    ctx.beginPath();
    ctx.moveTo(ex - bw, ey + browOffY - browTilt * 0.5);
    ctx.quadraticCurveTo(ex, ey + browOffY + browArch, ex + bw, ey + browOffY + browTilt * 0.5);
    ctx.stroke();

    // Eye
    if (expr === 'relieved' || expr === 'laugh') {
      ctx.strokeStyle = look.ink;
      ctx.lineWidth = 3.2 * scale;
      ctx.beginPath();
      ctx.moveTo(ex - 7 * scale, ey + 2 * scale);
      ctx.quadraticCurveTo(ex, ey - 7 * scale, ex + 7 * scale, ey + 2 * scale);
      ctx.stroke();
    } else if (blink > 0.72 || expr === 'exhausted') {
      ctx.strokeStyle = look.ink;
      ctx.lineWidth = 3.0 * scale;
      ctx.beginPath();
      ctx.moveTo(ex - 6.5 * scale, ey + 1 * scale);
      ctx.quadraticCurveTo(ex, ey + (expr === 'happy' ? -5 : 5) * scale, ex + 6.5 * scale, ey + 1 * scale);
      ctx.stroke();
    } else {
      const eyeW = (isToonEyes ? 7.4 : 5.5) * scale;
      const eyeH = (expr === 'shocked' || expr === 'panicked'
        ? (isToonEyes ? 9.2 : 6.2)
        : (isToonEyes ? 7.6 : 4.6)) * scale * (1 - blink * 0.75);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex + jx, ey, eyeW, Math.max(1.2, eyeH), 0, 0, Math.PI * 2);
      ctx.fill();
      if (isToonEyes) {
        ctx.strokeStyle = look.ink;
        ctx.lineWidth = 1.8 * scale;
        ctx.stroke();
      }
      const pupilR = (expr === 'shocked' || expr === 'panicked'
        ? (isToonEyes ? 2.4 : 2.1)
        : (isToonEyes ? 3.8 : 2.9)) * scale;
      const px = ex + lookX + jx;
      const py = ey + (expr === 'zoned_out' ? 1.5 * scale : 0);
      ctx.fillStyle = look.ink;
      ctx.beginPath();
      ctx.arc(px, py, pupilR, 0, Math.PI * 2);
      ctx.fill();
      // Faint cyan phone reflection on zoned_out eyes
      if (expr === 'zoned_out') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.beginPath();
        ctx.arc(px + 0.6 * scale, py + 0.8 * scale, pupilR * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      // Double specular catchlight dots so cartoon eyes look alive
      if (isToonEyes && eyeH > 3 * scale) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px - pupilR * 0.38, py - pupilR * 0.38, Math.max(1.1, pupilR * 0.36), 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px + pupilR * 0.34, py + pupilR * 0.34, Math.max(0.7, pupilR * 0.18), 0, Math.PI * 2);
        ctx.fill();
      }
      // Smug / skeptical / zoned_out upper lid clip
      if (expr === 'smug' || expr === 'skeptical' || expr === 'zoned_out') {
        ctx.fillStyle = look.head;
        const lidH = expr === 'zoned_out' ? eyeH * 0.85 : eyeH * 0.65;
        ctx.fillRect(ex - eyeW - 2 * scale, ey - eyeH - 2 * scale, eyeW * 2 + 4 * scale, lidH);
        ctx.strokeStyle = look.ink;
        ctx.lineWidth = 2.6 * scale;
        ctx.beginPath();
        ctx.moveTo(ex - eyeW, ey - eyeH + lidH - 2 * scale);
        ctx.lineTo(ex + eyeW, ey - eyeH + lidH - 2 * scale);
        ctx.stroke();
      }
    }
  });

  // Expressive Mouth (strictly ONE mouth shape per frame; 3-level smoothed lip-sync when talking)
  const my = hry * 0.44;
  const peakScale = mLevel === 2 ? 1.08 : 1.0;

  ctx.strokeStyle = look.ink;
  ctx.lineWidth = (isToonEyes ? 3.0 : 2.8) * scale;
  ctx.beginPath();
  if (expr === 'laugh') {
    ctx.fillStyle = '#3b071e';
    ctx.beginPath();
    ctx.arc(faceX, my - 2 * scale, 10.5 * scale * peakScale, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(faceX, my + 4.5 * scale, 5.5 * scale, 3.2 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(faceX - 7 * scale, my - 1.5 * scale, 14 * scale, 2.8 * scale);
  } else if (expr === 'panicked') {
    ctx.fillStyle = '#3b071e';
    ctx.beginPath();
    ctx.moveTo(faceX - 9 * scale, my + 2 * scale);
    ctx.lineTo(faceX - 4 * scale, my - 3 * scale * peakScale);
    ctx.lineTo(faceX, my + 3 * scale);
    ctx.lineTo(faceX + 4 * scale, my - 3 * scale * peakScale);
    ctx.lineTo(faceX + 9 * scale, my + 2 * scale);
    ctx.quadraticCurveTo(faceX, my + 9 * scale * peakScale, faceX - 9 * scale, my + 2 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'shocked' || expr === 'oops') {
    ctx.fillStyle = '#2d0a1a';
    ctx.ellipse(faceX, my + 1 * scale, 6.8 * scale, 8.2 * scale * peakScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(faceX - 4 * scale, my - 5.5 * scale, 8 * scale, 2.6 * scale);
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(faceX, my + 5.5 * scale, 4.2 * scale, 2.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mLevel === 2) {
    // Wide-open speech shape (level 2)
    ctx.fillStyle = '#2d0a1a';
    ctx.beginPath();
    ctx.ellipse(faceX, my + 1.5 * scale, 7.6 * scale, 6.6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(faceX - 4.8 * scale, my - 3.6 * scale, 9.6 * scale, 2.6 * scale);
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(faceX, my + 4.8 * scale, 4.4 * scale, 2.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mLevel === 1) {
    // Half-open speech shape (level 1)
    const offsetY = (expr === 'happy' || expr === 'relieved' || expr === 'idea') ? -1.2 * scale : (expr === 'worried' ? 2.0 * scale : 1.0 * scale);
    ctx.fillStyle = '#2d0a1a';
    ctx.lineWidth = 2.6 * scale;
    ctx.beginPath();
    ctx.ellipse(faceX, my + offsetY, 6.2 * scale, 3.8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'happy' || expr === 'idea' || expr === 'relieved') {
    ctx.arc(faceX, my - 3 * scale, 9.5 * scale, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  } else if (expr === 'worried') {
    ctx.arc(faceX, my + 6 * scale, 7.5 * scale, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
  } else if (expr === 'zoned_out') {
    ctx.ellipse(faceX, my + 2 * scale, 5.2 * scale, 2.6 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = look.ink;
    ctx.fill();
  } else if (expr === 'smug') {
    ctx.moveTo(faceX - 6 * scale, my + 2 * scale);
    ctx.quadraticCurveTo(faceX + 2 * scale, my + 4 * scale, faceX + 9 * scale, my - 2 * scale);
    ctx.stroke();
  } else if (expr === 'curious' || expr === 'skeptical') {
    ctx.moveTo(faceX - 6 * scale, my);
    ctx.lineTo(faceX + 6 * scale, my - 2 * scale);
    ctx.stroke();
  } else {
    ctx.moveTo(faceX - 5.5 * scale, my);
    ctx.quadraticCurveTo(faceX, my + 2.5 * scale, faceX + 5.5 * scale, my);
    ctx.stroke();
  }

  ctx.restore();
}

function drawHand(ctx, pos, elbow, mode, look, scale, skin, side = 1) {
  ctx.save();
  const ang = Math.atan2(pos.y - elbow.y, pos.x - elbow.x);
  ctx.translate(pos.x, pos.y);
  ctx.fillStyle = look.head;
  ctx.strokeStyle = look.ink;
  ctx.lineWidth = 2.6 * scale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const outlined = skin !== 'editorial';

  if (mode === 'thumbs_up') {
    // Always upright in world space regardless of forearm angle
    const dir = side >= 0 ? 1 : -1;
    ctx.scale(dir, 1);
    // Bold vertical thumb pointing UP
    ctx.beginPath();
    ctx.roundRect(-2.5 * scale, -18.5 * scale, 7.6 * scale, 15.5 * scale, 3.8 * scale);
    ctx.fill();
    if (outlined) ctx.stroke();
    // Chunky curled cartoon fist
    ctx.beginPath();
    ctx.roundRect(-8.8 * scale, -6.2 * scale, 17.6 * scale, 14.5 * scale, 6.2 * scale);
    ctx.fill();
    if (outlined) ctx.stroke();
    // Subtle curled finger ticks
    if (outlined) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.36)';
      ctx.lineWidth = 1.6 * scale;
      ctx.beginPath();
      ctx.moveTo(2.4 * scale, -1.8 * scale);
      ctx.lineTo(7.4 * scale, -1.8 * scale);
      ctx.moveTo(2.8 * scale, 2.8 * scale);
      ctx.lineTo(7.4 * scale, 2.8 * scale);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Mirror local Y when arm aims leftward so thumbs always sit on the natural upper side
  const flipY = Math.cos(ang) < 0 ? -1 : 1;
  ctx.rotate(ang);
  ctx.scale(1, flipY);

  if (mode === 'point') {
    ctx.beginPath();
    ctx.ellipse(1.5 * scale, 0.5 * scale, 8.8 * scale, 6.2 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    if (outlined) ctx.stroke();
    // Pointing index finger
    ctx.beginPath();
    ctx.roundRect(5 * scale, -4.4 * scale, 14 * scale, 5.8 * scale, 2.9 * scale);
    ctx.fill();
    if (outlined) ctx.stroke();
    // Tucked thumb
    ctx.beginPath();
    ctx.ellipse(0.5 * scale, -6.2 * scale, 4.0 * scale, 3.2 * scale, -0.3, 0, Math.PI * 2);
    ctx.fill();
    if (outlined) ctx.stroke();
  } else if (mode === 'hold_phone' || mode === 'hold_mug') {
    ctx.beginPath();
    ctx.ellipse(1.5 * scale, 0, 8.6 * scale, 7.0 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    if (outlined) ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(1.5 * scale, -8.5 * scale, 6.0 * scale, 7.5 * scale, 3.0 * scale);
    ctx.fill();
    if (outlined) ctx.stroke();
  } else if (mode === 'open') {
    ctx.beginPath();
    ctx.ellipse(2.5 * scale, 0, 9.6 * scale, 7.4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    if (outlined) ctx.stroke();
    // Distinct warm thumb silhouette
    ctx.beginPath();
    ctx.roundRect(-2.8 * scale, -11.5 * scale, 6.6 * scale, 9.2 * scale, 3.3 * scale);
    ctx.fill();
    if (outlined) ctx.stroke();
    if (outlined) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 1.5 * scale;
      ctx.beginPath();
      ctx.moveTo(6.5 * scale, -2.5 * scale);
      ctx.lineTo(10.2 * scale, -2.5 * scale);
      ctx.moveTo(6.5 * scale, 2.2 * scale);
      ctx.lineTo(10.2 * scale, 2.2 * scale);
      ctx.stroke();
    }
  } else if (mode === 'chin') {
    ctx.beginPath();
    ctx.ellipse(1.5 * scale, 0, 8.8 * scale, 6.8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    if (outlined) ctx.stroke();
    // Curled finger pad resting under chin
    ctx.beginPath();
    ctx.roundRect(3 * scale, -8.2 * scale, 8.2 * scale, 5.8 * scale, 2.9 * scale);
    ctx.fill();
    if (outlined) ctx.stroke();
  } else if (mode === 'hip' || mode === 'fist') {
    ctx.beginPath();
    ctx.roundRect(-6.8 * scale, -7.2 * scale, 15.2 * scale, 14.4 * scale, 6.5 * scale);
    ctx.fill();
    if (outlined) ctx.stroke();
    if (outlined) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.30)';
      ctx.lineWidth = 1.5 * scale;
      ctx.beginPath();
      ctx.moveTo(2.0 * scale, -2.0 * scale);
      ctx.lineTo(6.5 * scale, -2.0 * scale);
      ctx.moveTo(2.0 * scale, 2.5 * scale);
      ctx.lineTo(6.5 * scale, 2.5 * scale);
      ctx.stroke();
    }
  } else {
    // Relaxed cartoon mitten hand with subtle thumb bump
    ctx.beginPath();
    ctx.ellipse(1.2 * scale, 0, 8.4 * scale, 6.6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    if (outlined) ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-1.2 * scale, -6.4 * scale, 3.8 * scale, 4.6 * scale, -0.35, 0, Math.PI * 2);
    ctx.fill();
    if (outlined) ctx.stroke();
  }
  ctx.restore();
}

function drawShoe(ctx, pos, yaw, look, scale, skin) {
  ctx.save();
  const dir = yaw >= 0 ? 1 : -1;
  ctx.translate(pos.x + dir * 6 * scale, pos.y - 3 * scale);
  if (skin === 'ink-toon') {
    // Cartoon sneaker with flat sole + toe cap + accent stripe
    ctx.fillStyle = look.shoe;
    ctx.strokeStyle = look.ink;
    ctx.lineWidth = 2.8 * scale;
    ctx.beginPath();
    ctx.roundRect(-13 * scale, -7 * scale, 28 * scale, 13 * scale, [7 * scale, 7 * scale, 4 * scale, 4 * scale]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = look.sole || '#334155';
    ctx.beginPath();
    ctx.roundRect(-13.5 * scale, 2 * scale, 29 * scale, 4.5 * scale, 2.2 * scale);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = look.accent || '#22d3ee';
    ctx.lineWidth = 2.4 * scale;
    ctx.beginPath();
    ctx.moveTo(-4 * scale, -2 * scale);
    ctx.lineTo(dir * 7 * scale, -2 * scale);
    ctx.stroke();
  } else {
    ctx.fillStyle = look.shoe;
    ctx.strokeStyle = look.ink;
    ctx.lineWidth = 2.4 * scale;
    ctx.beginPath();
    ctx.ellipse(0, 1 * scale, 12 * scale, 6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    if (skin === 'sketch-rough' || skin === 'stick-expressive') ctx.stroke();
  }
  ctx.restore();
}

function shadeHex(hex, delta) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const clampByte = (n) => Math.max(0, Math.min(255, n));
  const r = clampByte(parseInt(full.slice(0, 2), 16) + delta);
  const g = clampByte(parseInt(full.slice(2, 4), 16) + delta);
  const b = clampByte(parseInt(full.slice(4, 6), 16) + delta);
  return `rgb(${r},${g},${b})`;
}

/**
 * Corner host medallion with zr-motion-aligned safe-zone placement and reaction rules:
 * - Width 18-26% of frame (default 23%), strictly inside 9:16 safe-zone bottom (<= 1380px).
 * - Smooth 40px ease-out slide entrance (never pops), 1-shot hop/nod reaction.
 * - Glances toward main content instead of staring at camera continuously.
 * - Uses 3-level smoothed lip-sync (`mouthLevel`) + deterministic breathing & blink.
 */
export function drawHostCorner(ctx, w, h, tSec, opts = {}) {
  const isPortrait = h > w;
  const side = opts.side === 'left' ? 'left' : 'right';
  const widthFrac = clamp(opts.widthFrac ?? 0.23, 0.18, 0.26);
  const cardW = Math.round(w * widthFrac);
  const cardH = Math.round(cardW * 1.12);
  const defaultMarginX = isPortrait
    ? (side === 'right' ? ZR_PORTRAIT_SAFE_ZONE.rightPad : ZR_PORTRAIT_SAFE_ZONE.left)
    : 64;
  const marginX = opts.marginX ?? defaultMarginX;
  const maxSafeBottom = isPortrait ? h - ZR_PORTRAIT_SAFE_ZONE.bottomPad : h - 110;
  const bottomY = Math.min(opts.bottomY ?? maxSafeBottom, maxSafeBottom);
  const enterP = clamp(opts.enterProgress ?? 1, 0, 1);
  const easeOut = 1 - Math.pow(1 - enterP, 3);
  const slideDir = side === 'right' ? 1 : -1;
  const slideOffset = (1 - easeOut) * 40 * slideDir;

  const reactP = clamp(opts.reactProgress ?? 0, 0, 1);
  const hopY = reactP > 0 && reactP < 1 ? -10 * Math.sin(reactP * Math.PI) : 0;
  const nodDeg = reactP > 0 && reactP < 1 ? 3.5 * Math.sin(reactP * Math.PI) : 0;

  const cardX = (side === 'right' ? w - marginX - cardW : marginX) + slideOffset;
  const cardY = bottomY - cardH + hopY;
  const radius = 28;
  const look = opts.look || CHARACTER_LOOKS.zr_hoodie;
  const accent = opts.accent || '#c084fc';
  const lookAtContent = opts.lookAtContent !== false;
  const face = faceAt(tSec, [[0, opts.expr || 'curious']], opts.seed ?? 37);
  const charScale = (cardW / 248) * 1.06;
  const yaw = opts.yaw !== undefined ? opts.yaw : (lookAtContent ? (side === 'right' ? -0.42 : 0.42) : 0);
  const gaze = opts.lookDir !== undefined ? opts.lookDir : (lookAtContent ? (side === 'right' ? -0.7 : 0.7) : 0);

  ctx.save();
  ctx.globalAlpha = easeOut;

  // Hard comic drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
  ctx.beginPath();
  ctx.roundRect(cardX + 7, cardY + 9, cardW, cardH, radius);
  ctx.fill();

  // Clipped medallion backdrop + waist-up character
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, radius);
  const bg = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  bg.addColorStop(0, opts.bgTop || '#251a47');
  bg.addColorStop(1, opts.bgBot || '#110d22');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();

  // Soft accent halo behind host head
  const halo = ctx.createRadialGradient(
    cardX + cardW * 0.5,
    cardY + cardH * 0.42,
    8,
    cardX + cardW * 0.5,
    cardY + cardH * 0.42,
    cardW * 0.58
  );
  halo.addColorStop(0, 'rgba(192, 132, 252, 0.30)');
  halo.addColorStop(1, 'rgba(192, 132, 252, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  const hostPoseRight = {
    lean: -4,
    headTilt: -3,
    squash: 0,
    armL: { a: 42, b: 78 },
    armR: { a: -22, b: 44 },
    handL: 'open',
    handR: 'hip',
  };
  const hostPoseLeft = {
    lean: 4,
    headTilt: 3,
    squash: 0,
    armL: { a: 22, b: -44 },
    armR: { a: -42, b: -78 },
    handL: 'hip',
    handR: 'open',
  };
  const basePose = opts.pose || (side === 'right' ? hostPoseRight : hostPoseLeft);
  drawCharacter(
    ctx,
    {
      ...basePose,
      x: cardX + cardW * 0.5,
      y: cardY + cardH + 100 * charScale,
      scale: charScale,
      yaw,
      look: gaze,
      headTilt: (basePose.headTilt ?? 0) + nodDeg,
      expr: opts.expr || face.expr,
      blink: face.blink,
      mouthLevel: opts.mouthLevel ?? 0,
      tSec,
    },
    look,
    { skin: look.skin || 'ink-toon', rimSide: side === 'right' ? -1 : 1, rimColor: '#c084fc' }
  );
  ctx.restore();

  // Bold ink outline matching cartoon world + inner violet accent rim
  ctx.strokeStyle = look.ink || '#0f172a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, radius);
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(cardX + 4, cardY + 4, cardW - 8, cardH - 8, Math.max(8, radius - 4));
  ctx.stroke();

  // Optional non-repeating short reaction chip perched above medallion
  if (opts.reactionChip) {
    const label = String(opts.reactionChip).trim();
    if (label) {
      ctx.font = '800 18px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
      const pw = Math.max(84, ctx.measureText(label).width + 26);
      const ph = 32;
      const px = clamp(
        cardX + cardW * 0.5 - pw * 0.5,
        isPortrait ? ZR_PORTRAIT_SAFE_ZONE.left : 16,
        w - pw - (isPortrait ? ZR_PORTRAIT_SAFE_ZONE.rightPad : 16)
      );
      const py = cardY - 22;
      ctx.fillStyle = accent;
      ctx.strokeStyle = look.ink || '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px + pw * 0.5, py + ph * 0.5 + 1);
    }
  }

  ctx.restore();
  return { x: cardX, y: cardY, w: cardW, h: cardH };
}
