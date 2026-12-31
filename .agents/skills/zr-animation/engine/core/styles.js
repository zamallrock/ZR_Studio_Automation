/**
 * Multi-Style Scene Primitives: 5 distinct visual engines on one deterministic frame clock.
 * Styles: `character-acting`, `editorial-motion`, `sketch-notebook`, `collage-25d`, `spatial-3d`.
 */

import { clamp, EASING, lerp, seededRnd, spring, SPRING_PRESETS } from './math.js';
import { ZR_PORTRAIT_SAFE_ZONE } from './camera.js';
import { colorWithAlpha, drawHalftoneOverlay } from './lighting.js';
import { drawRoughArrow, drawRoughEllipse, drawRoughLine, drawRoughRect } from './rough.js';

export const STYLE_IDS = [
  'character-acting',
  'editorial-motion',
  'sketch-notebook',
  'collage-25d',
  'spatial-3d',
];

/** Draw rounded rectangle helper with optional shadow and border. */
export function drawRoundedBox(ctx, x, y, w, h, r = 16, opts = {}) {
  const { fill = null, stroke = null, lineWidth = 2, shadow = null } = opts;
  ctx.save();
  if (shadow) {
    ctx.shadowColor = shadow.color || 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = shadow.blur ?? 24;
    ctx.shadowOffsetX = shadow.dx ?? 0;
    ctx.shadowOffsetY = shadow.dy ?? 10;
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.shadowColor = 'transparent';
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

// ============================================================================
// 1. CHARACTER-ACTING STAGE (Perspective Room + Practical Lights + Props)
// ============================================================================

export function drawRoomStage(ctx, w, h, tSec, opts = {}) {
  const {
    wallTop = '#182138',
    wallBot = '#12182b',
    floorColor = '#0c1120',
    floorLine = 'rgba(255,255,255,0.06)',
    horizonY = h * 0.68,
    windowRect = { x: w * 0.56, y: h * 0.22, w: w * 0.30, h: h * 0.24 },
    skyTop = '#25396e',
    skyBot = '#e89068',
    sunGlow = '#ffd29d',
    furnished = false,
  } = opts;

  ctx.save();
  // Back wall gradient
  const wg = ctx.createLinearGradient(0, 0, 0, horizonY);
  wg.addColorStop(0, wallTop);
  wg.addColorStop(1, wallBot);
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, w, horizonY);

  // Subtle side wall depth lines converging toward center horizon
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.12, h * 0.12);
  ctx.lineTo(w * 0.12, horizonY);
  ctx.lineTo(0, h * 0.78);
  ctx.closePath();
  ctx.fill();

  // Floor with perspective boards
  ctx.fillStyle = floorColor;
  ctx.fillRect(0, horizonY, w, h - horizonY);
  ctx.strokeStyle = floorLine;
  ctx.lineWidth = 2;
  const cx = w * 0.5;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 75, horizonY);
    ctx.lineTo(cx + i * 260, h);
    ctx.stroke();
  }
  // Baseboard
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, horizonY - 8, w, 8);

  if (furnished) {
    // Cozy floor rug
    ctx.fillStyle = '#31204f';
    ctx.strokeStyle = '#690aae';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, horizonY + 130, w * 0.34, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, horizonY + 130, w * 0.28, 30, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Framed wall poster on left wall
    drawRoundedBox(ctx, w * 0.14, h * 0.23, 128, 164, 10, { fill: '#1e1b4b', stroke: '#0f172a', lineWidth: 5 });
    ctx.fillStyle = '#9635da';
    ctx.beginPath();
    ctx.arc(w * 0.14 + 64, h * 0.23 + 70, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(w * 0.14 + 28, h * 0.23 + 120, 72, 10);
    ctx.fillStyle = 'rgba(248,250,252,0.5)';
    ctx.fillRect(w * 0.14 + 40, h * 0.23 + 138, 48, 7);

    // Subtle violet ambient baseboard strip
    const glow = ctx.createLinearGradient(0, horizonY - 24, 0, horizonY + 8);
    glow.addColorStop(0, 'rgba(150, 53, 218, 0)');
    glow.addColorStop(1, 'rgba(150, 53, 218, 0.28)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, horizonY - 24, w, 32);
  }

  // Practical lit window with warm dusk sky & rays
  if (windowRect) {
    const wr = windowRect;
    const sg = ctx.createLinearGradient(wr.x, wr.y, wr.x, wr.y + wr.h);
    sg.addColorStop(0, skyTop);
    sg.addColorStop(1, skyBot);
    drawRoundedBox(ctx, wr.x, wr.y, wr.w, wr.h, 10, {
      fill: sg,
      stroke: '#2a3352',
      lineWidth: 10,
    });
    // Sun orb
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(wr.x + wr.w * 0.72, wr.y + wr.h * 0.74, wr.w * 0.16, 0, Math.PI * 2);
    ctx.fill();
    // Window mullions
    ctx.strokeStyle = '#1b2238';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(wr.x + wr.w * 0.5, wr.y);
    ctx.lineTo(wr.x + wr.w * 0.5, wr.y + wr.h);
    ctx.moveTo(wr.x, wr.y + wr.h * 0.5);
    ctx.lineTo(wr.x + wr.w, wr.y + wr.h * 0.5);
    ctx.stroke();

    // Soft window sunbeam onto floor
    const beam = ctx.createLinearGradient(wr.x, wr.y, wr.x - 160, h);
    beam.addColorStop(0, colorWithAlpha(sunGlow, 0.15));
    beam.addColorStop(1, colorWithAlpha(sunGlow, 0));
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(wr.x, wr.y + wr.h);
    ctx.lineTo(wr.x + wr.w, wr.y + wr.h);
    ctx.lineTo(wr.x + wr.w * 0.6, h);
    ctx.lineTo(wr.x - 240, h);
    ctx.closePath();
    ctx.fill();

    if (furnished) {
      // Draped curtains framing the window
      ctx.fillStyle = '#3b2459';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(wr.x - 26, wr.y - 14, 42, wr.h + 44, [6, 6, 18, 6]);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(wr.x + wr.w - 16, wr.y - 14, 42, wr.h + 44, [6, 6, 6, 18]);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(wr.x - 38, wr.y - 16);
      ctx.lineTo(wr.x + wr.w + 38, wr.y - 16);
      ctx.stroke();
    }
  }

  // Hanging pendant lamp swaying subtly with tSec
  const lampX = w * 0.34;
  const sway = Math.sin(tSec * 1.1) * 0.04;
  ctx.save();
  ctx.translate(lampX, 0);
  ctx.rotate(sway);
  ctx.strokeStyle = '#0f1320';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, h * 0.16);
  ctx.stroke();
  ctx.fillStyle = '#28314d';
  ctx.beginPath();
  ctx.moveTo(-42, h * 0.19);
  ctx.lineTo(42, h * 0.19);
  ctx.lineTo(24, h * 0.15);
  ctx.lineTo(-24, h * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe5a3';
  ctx.beginPath();
  ctx.arc(0, h * 0.195, 11, 0, Math.PI);
  ctx.fill();
  ctx.restore();

  ctx.restore();
  return {
    horizonY,
    lampLight: { x: lampX, y: h * 0.21, r: w * 0.45, color: '#ffd18c', glowAlpha: 0.18 },
    windowLight: windowRect
      ? { x: windowRect.x + windowRect.w * 0.5, y: windowRect.y + windowRect.h * 0.5, r: w * 0.52, color: '#ffb57c', glowAlpha: 0.14 }
      : null,
  };
}

/** Clean bright daylight studio world — ideal contrast for bold charcoal stick figures. */
export function drawDaylightStudioStage(ctx, w, h, tSec, opts = {}) {
  const {
    wallTop = '#f8f4ec',
    wallBot = '#ebe3d5',
    floorColor = '#dfd4c1',
    accent = '#10b981',
    horizonY = h * 0.68,
  } = opts;

  ctx.save();
  const wg = ctx.createLinearGradient(0, 0, 0, horizonY);
  wg.addColorStop(0, wallTop);
  wg.addColorStop(1, wallBot);
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, w, horizonY);

  // Soft architectural skylight spotlight on back wall
  const spot = ctx.createRadialGradient(w * 0.5, h * 0.36, 40, w * 0.5, h * 0.38, w * 0.65);
  spot.addColorStop(0, 'rgba(255,255,255,0.75)');
  spot.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, horizonY);

  // Minimalist floating wall shelf / accent graphic frame
  ctx.strokeStyle = 'rgba(24,24,27,0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(w, horizonY);
  ctx.stroke();

  // Floor plane with subtle warm grid lines
  ctx.fillStyle = floorColor;
  ctx.fillRect(0, horizonY, w, h - horizonY);
  ctx.strokeStyle = 'rgba(24,24,27,0.06)';
  ctx.lineWidth = 2;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * 90, horizonY);
    ctx.lineTo(w * 0.5 + i * 280, h);
    ctx.stroke();
  }

  // Subtle floating studio geometric shapes drifting smoothly in far background
  ctx.fillStyle = colorWithAlpha(accent, 0.14);
  const floatY = Math.sin(tSec * 1.1) * 14;
  ctx.beginPath();
  ctx.arc(w * 0.82, h * 0.24 + floatY, 76, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return { horizonY };
}

/** Crisp outdoor daylight skyline/hillside stage — airy blue sky, drifting clouds, grass/ground. */
export function drawOutdoorStage(ctx, w, h, tSec, opts = {}) {
  const {
    skyTop = '#38bdf8',
    skyBot = '#e0f2fe',
    hillBack = '#6ee7b7',
    hillFront = '#10b981',
    groundColor = '#065f46',
    horizonY = h * 0.67,
  } = opts;

  ctx.save();
  const sg = ctx.createLinearGradient(0, 0, 0, horizonY);
  sg.addColorStop(0, skyTop);
  sg.addColorStop(1, skyBot);
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, w, horizonY);

  // Warm sun orb top-right
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(w * 0.78, h * 0.20, 62, 0, Math.PI * 2);
  ctx.fill();

  // Drifting stylized clouds
  const cloudX = ((tSec * 22) % (w + 320)) - 160;
  for (const [cx, cy, s] of [[cloudX, h * 0.19, 1.0], [(cloudX + w * 0.55) % (w + 320) - 160, h * 0.29, 0.8]]) {
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.arc(cx, cy, 38 * s, 0, Math.PI * 2);
    ctx.arc(cx + 34 * s, cy - 10 * s, 44 * s, 0, Math.PI * 2);
    ctx.arc(cx + 72 * s, cy, 34 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling parallax hills
  ctx.fillStyle = hillBack;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.quadraticCurveTo(w * 0.28, horizonY - 110, w * 0.62, horizonY - 30);
  ctx.quadraticCurveTo(w * 0.85, horizonY + 10, w, horizonY - 60);
  ctx.lineTo(w, horizonY + 40);
  ctx.lineTo(0, horizonY + 40);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = hillFront;
  ctx.beginPath();
  ctx.moveTo(0, horizonY - 25);
  ctx.quadraticCurveTo(w * 0.42, horizonY + 25, w, horizonY - 50);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Foreground path/ground deck
  ctx.fillStyle = groundColor;
  ctx.fillRect(0, horizonY, w, h - horizonY);
  ctx.restore();

  return { horizonY };
}

/** Atmospheric twilight/golden-hour storybook stage for full narrative visualization. */
export function drawStorybookStage(ctx, w, h, tSec, opts = {}) {
  const {
    skyTop = '#23141c',
    skyMid = '#4c2334',
    skyBot = '#e06d53',
    hillBack = '#341c28',
    hillFront = '#24141d',
    groundColor = '#190e15',
    accent = '#eab308',
    horizonY = h * 0.68,
    chapterTag = '',
  } = opts;

  ctx.save();
  const sg = ctx.createLinearGradient(0, 0, 0, horizonY);
  sg.addColorStop(0, skyTop);
  sg.addColorStop(0.58, skyMid);
  sg.addColorStop(1, skyBot);
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, w, horizonY);

  // Subtle twinkling storybook stars in upper dusk sky
  for (let i = 0; i < 18; i++) {
    const sx = ((i * 197 + 43) % 100) * 0.01 * w;
    const sy = ((i * 131 + 19) % 44) * 0.01 * horizonY;
    const alpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(tSec * 2.1 + i * 1.4));
    ctx.fillStyle = `rgba(254, 243, 199, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3 === 0 ? 2.4 : 1.5), 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm lantern moon / horizon sun orb
  const orbX = w * 0.74;
  const orbY = horizonY * 0.36;
  const halo = ctx.createRadialGradient(orbX, orbY, 12, orbX, orbY, 180);
  halo.addColorStop(0, colorWithAlpha(accent, 0.42));
  halo.addColorStop(1, colorWithAlpha(accent, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, horizonY);

  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(orbX, orbY, 44, 0, Math.PI * 2);
  ctx.fill();

  // Layered silhouette ridges for storybook depth
  ctx.fillStyle = hillBack;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.quadraticCurveTo(w * 0.22, horizonY - 120, w * 0.52, horizonY - 40);
  ctx.quadraticCurveTo(w * 0.80, horizonY - 95, w, horizonY - 25);
  ctx.lineTo(w, horizonY + 30);
  ctx.lineTo(0, horizonY + 30);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = hillFront;
  ctx.beginPath();
  ctx.moveTo(0, horizonY - 18);
  ctx.quadraticCurveTo(w * 0.38, horizonY + 18, w, horizonY - 45);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Ground deck + soft lantern rim along stage floor
  ctx.fillStyle = groundColor;
  ctx.fillRect(0, horizonY, w, h - horizonY);
  const pathGlow = ctx.createLinearGradient(0, horizonY, 0, horizonY + 46);
  pathGlow.addColorStop(0, colorWithAlpha(accent, 0.16));
  pathGlow.addColorStop(1, colorWithAlpha(accent, 0));
  ctx.fillStyle = pathGlow;
  ctx.fillRect(0, horizonY, w, 46);

  if (chapterTag) {
    ctx.font = '700 20px Georgia, serif';
    ctx.fillStyle = 'rgba(252, 245, 232, 0.72)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(chapterTag.toUpperCase(), 38, 34);
  }

  ctx.restore();
  return {
    horizonY,
    lanternLight: { x: orbX, y: orbY, r: Math.max(w, h) * 0.55, color: accent },
  };
}

/** Archival documentary film stage — darkroom slate, projector beam, letterbox marks & optional date stamp. */
export function drawDocumentaryStage(ctx, w, h, tSec, opts = {}) {
  const {
    bgTop = '#0c0e12',
    bgBot = '#151922',
    floorColor = '#090b0f',
    accent = '#e2a84b',
    secondary = '#5ba4cf',
    horizonY = h * 0.68,
    dateTag = '',
    letterbox = true,
  } = opts;

  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 0, horizonY);
  bg.addColorStop(0, bgTop);
  bg.addColorStop(1, bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, horizonY);

  // Subtle moving archival timeline ticks along horizon
  const tickStep = 72;
  const tickShift = (tSec * 8) % tickStep;
  ctx.strokeStyle = colorWithAlpha(secondary, 0.14);
  ctx.lineWidth = 1.5;
  for (let x = -tickStep; x < w + tickStep; x += tickStep) {
    const tx = x + tickShift;
    ctx.beginPath();
    ctx.moveTo(tx, horizonY - 22);
    ctx.lineTo(tx, horizonY - 6);
    ctx.stroke();
  }

  // Soft projector beam sweeping gently from off-frame upper-left aperture
  const beamSway = Math.sin(tSec * 0.65) * 28;
  const srcX = w * 0.10;
  const srcY = -40;
  const beam = ctx.createLinearGradient(srcX, 0, w * 0.56 + beamSway, horizonY);
  beam.addColorStop(0, colorWithAlpha(accent, 0.22));
  beam.addColorStop(0.55, colorWithAlpha(accent, 0.07));
  beam.addColorStop(1, colorWithAlpha(accent, 0));
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(srcX - 45, srcY);
  ctx.lineTo(srcX + 55, srcY);
  ctx.lineTo(w * 0.80 + beamSway, horizonY);
  ctx.lineTo(w * 0.22 + beamSway, horizonY);
  ctx.closePath();
  ctx.fill();

  // Floor plane
  ctx.fillStyle = floorColor;
  ctx.fillRect(0, horizonY, w, h - horizonY);
  ctx.strokeStyle = colorWithAlpha(accent, 0.18);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(w, horizonY);
  ctx.stroke();

  // Subtle cinema letterbox bars & corner registration marks
  const barH = letterbox ? Math.round(h * 0.036) : 0;
  if (barH > 0) {
    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);
  }

  const mPadX = Math.round(w * 0.045);
  const mPadY = barH + 22;
  const mLen = 22;
  ctx.strokeStyle = 'rgba(243, 234, 216, 0.26)';
  ctx.lineWidth = 2;
  for (const [cx, cy, dx, dy] of [
    [mPadX, mPadY, 1, 1],
    [w - mPadX, mPadY, -1, 1],
    [mPadX, h - mPadY, 1, -1],
    [w - mPadX, h - mPadY, -1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * mLen);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * mLen, cy);
    ctx.stroke();
  }

  if (dateTag) {
    const label = String(dateTag).toUpperCase();
    const isPortrait = h > w;
    ctx.font = '700 18px "JetBrains Mono", "Courier New", monospace';
    const tw = ctx.measureText(label).width;
    const tagX = isPortrait ? ZR_PORTRAIT_SAFE_ZONE.left : mPadX + 18;
    const tagY = isPortrait ? ZR_PORTRAIT_SAFE_ZONE.top : barH + 34;
    drawRoundedBox(ctx, tagX, tagY, tw + 26, 32, 4, {
      fill: 'rgba(12, 14, 18, 0.78)',
      stroke: colorWithAlpha(accent, 0.65),
      lineWidth: 1.5,
    });
    ctx.fillStyle = accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, tagX + 13, tagY + 16);
  }

  ctx.restore();
  return {
    horizonY,
    projectorLight: { x: w * 0.44, y: h * 0.36, r: Math.max(w, h) * 0.56, color: accent, glowAlpha: 0.16 },
  };
}

/** Animated documentary lower-third nameplate / context callout (safe-zone aware). */
export function drawDocumentaryLowerThird(ctx, w, h, title, subtitle = '', progress = 1, opts = {}) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.02 || !title) return;

  const isPortrait = h > w;
  const {
    x = isPortrait ? ZR_PORTRAIT_SAFE_ZONE.left : 96,
    y = isPortrait ? h - ZR_PORTRAIT_SAFE_ZONE.bottomPad - 96 : h - 230,
    accent = '#e2a84b',
    bg = 'rgba(12, 14, 18, 0.86)',
    titleColor = '#f3ead8',
    subtitleColor = 'rgba(243, 234, 216, 0.78)',
  } = opts;

  const barE = EASING.entranceSharp(clamp(p / 0.4));
  const cardE = EASING.entranceSharp(clamp((p - 0.12) / 0.55));
  const textE = EASING.settleSoft(clamp((p - 0.28) / 0.5));

  ctx.save();
  const titleFont = isPortrait ? '700 34px Georgia, "Times New Roman", serif' : '700 38px Georgia, "Times New Roman", serif';
  const subFont = isPortrait ? '600 20px Inter, system-ui, sans-serif' : '600 22px Inter, system-ui, sans-serif';

  ctx.font = titleFont;
  const titleW = ctx.measureText(title).width;
  ctx.font = subFont;
  const subW = subtitle ? ctx.measureText(subtitle).width : 0;

  const maxCardW = w - x - (isPortrait ? ZR_PORTRAIT_SAFE_ZONE.rightPad : 120);
  const cardW = Math.min(maxCardW, Math.max(280, Math.max(titleW, subW) + 54));
  const cardH = subtitle ? 96 : 64;

  ctx.fillStyle = accent;
  ctx.fillRect(x, y, 6, cardH * barE);

  if (cardE > 0.01) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 6, y, (cardW - 6) * cardE, cardH);
    ctx.clip();

    ctx.fillStyle = bg;
    ctx.fillRect(x + 6, y, cardW - 6, cardH);
    ctx.strokeStyle = colorWithAlpha(accent, 0.32);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 6, y, cardW - 6, cardH);

    ctx.globalAlpha = textE;
    const textShift = lerp(18, 0, textE);
    ctx.fillStyle = titleColor;
    ctx.font = titleFont;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 26 - textShift, y + (subtitle ? 34 : cardH * 0.5));

    if (subtitle) {
      ctx.fillStyle = subtitleColor;
      ctx.font = subFont;
      ctx.fillText(subtitle, x + 26 - textShift, y + 68);
    }
    ctx.restore();
  }
  ctx.restore();
}

/** Draw grounded desk/table with real legs and floor shadow. */
export function drawDeskProp(ctx, x, y, w, h, floorY, opts = {}) {
  const { top = '#4b3b34', leg = '#2c2320', rim = '#ffd6a5' } = opts;
  ctx.save();
  // Ground contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, floorY + 4, w * 0.54, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs
  ctx.fillStyle = leg;
  ctx.fillRect(x + 18, y + h - 4, 14, floorY - (y + h - 4));
  ctx.fillRect(x + w - 32, y + h - 4, 14, floorY - (y + h - 4));
  // Tabletop
  drawRoundedBox(ctx, x, y, w, h, 8, { fill: top });
  // Lit top rim
  ctx.strokeStyle = rim;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 2);
  ctx.lineTo(x + w - 6, y + 2);
  ctx.stroke();
  ctx.restore();
}

/** Draw handheld glowing phone prop (attaches cleanly to `handPos`!). */
export function drawPhoneProp(ctx, x, y, scale = 1, angleRad = 0, opts = {}) {
  const { screenColor = '#38bdf8', notifCount = 0, glow = true, scrollT = null } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.scale(scale, scale);

  if (glow) {
    const g = ctx.createRadialGradient(0, -18, 4, 0, -18, 68);
    g.addColorStop(0, colorWithAlpha(screenColor, 0.38));
    g.addColorStop(1, colorWithAlpha(screenColor, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -18, 68, 0, Math.PI * 2);
    ctx.fill();
  }

  drawRoundedBox(ctx, -17, -35, 34, 58, 7, { fill: '#0f172a', stroke: '#020617', lineWidth: 3 });
  drawRoundedBox(ctx, -13, -30, 26, 46, 3, { fill: scrollT !== null ? '#0b1224' : screenColor });

  // Animated scrolling feed bars inside screen when scrollT is provided
  if (scrollT !== null) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-13, -30, 26, 46, 3);
    ctx.clip();
    const feedColors = ['#a855f7', '#38bdf8', '#fb7185', '#fbbf24'];
    const shift = (scrollT * 34) % 24;
    for (let i = -1; i < 4; i++) {
      const fy = -26 + i * 24 - shift;
      ctx.fillStyle = feedColors[(i + 4) % feedColors.length];
      ctx.beginPath();
      ctx.roundRect(-10, fy, 20, 14, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(-10, fy + 16, 14, 3);
    }
    ctx.restore();
  }

  if (notifCount > 0) {
    const pulse = scrollT !== null ? 1 + Math.sin(scrollT * 10) * 0.14 : 1;
    ctx.save();
    ctx.translate(14, -30);
    ctx.scale(pulse, pulse);
    if (scrollT !== null) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 13 + Math.sin(scrollT * 8) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(notifCount), 0, 0.5);
    ctx.restore();
  }
  ctx.restore();
}

// ============================================================================
// 2. EDITORIAL MOTION GRAPHICS (Vox / SaaS Kinetic Charts & Callouts)
// ============================================================================

export function drawEditorialBackdrop(ctx, w, h, tSec, opts = {}) {
  const { bg = '#0b1020', gridColor = 'rgba(148,163,184,0.08)', accent = '#38bdf8' } = opts;
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle moving dot-grid / hairlines (never static!)
  const spacing = 64;
  const shiftY = (tSec * 14) % spacing;
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = -spacing; y < h + spacing; y += spacing) {
    ctx.beginPath();
    ctx.moveTo(0, y + shiftY);
    ctx.lineTo(w, y + shiftY);
    ctx.stroke();
  }

  // Soft ambient corner orb
  const g = ctx.createRadialGradient(w * 0.8, h * 0.2, 10, w * 0.8, h * 0.2, w * 0.7);
  g.addColorStop(0, colorWithAlpha(accent, 0.14));
  g.addColorStop(1, colorWithAlpha(accent, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** Animated spline line chart with draw-on progress, glowing tip, and kinetic value tag. */
export function drawAnimatedSplineChart(ctx, x, y, w, h, values, progress, opts = {}) {
  const {
    stroke = '#38bdf8',
    fillBottom = 'rgba(56,189,248,0.18)',
    axisColor = 'rgba(255,255,255,0.16)',
    label = '',
  } = opts;
  const p = clamp(progress, 0, 1);
  if (values.length < 2) return;

  ctx.save();
  // Clean horizontal rules (restraint: single weight & color)
  ctx.strokeStyle = axisColor;
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 3; i++) {
    const ry = y + (i / 3) * h;
    ctx.beginPath();
    ctx.moveTo(x, ry);
    ctx.lineTo(x + w, ry);
    ctx.stroke();
  }

  const pts = values.map((v, i) => ({
    x: x + (i / (values.length - 1)) * w,
    y: y + h - clamp(v, 0, 1) * h,
  }));

  const maxSeg = (pts.length - 1) * EASING.entranceSharp(p);
  const fullCount = Math.floor(maxSeg);
  const frac = maxSeg - fullCount;

  const drawn = pts.slice(0, fullCount + 1);
  if (fullCount < pts.length - 1) {
    const a = pts[fullCount];
    const b = pts[fullCount + 1];
    drawn.push({ x: lerp(a.x, b.x, frac), y: lerp(a.y, b.y, frac) });
  }

  if (drawn.length >= 2) {
    // Area fill under curve
    const areaGrad = ctx.createLinearGradient(0, y, 0, y + h);
    areaGrad.addColorStop(0, fillBottom);
    areaGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = areaGrad;
    ctx.beginPath();
    ctx.moveTo(drawn[0].x, y + h);
    drawn.forEach((pt) => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(drawn[drawn.length - 1].x, y + h);
    ctx.closePath();
    ctx.fill();

    // Line
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    drawn.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    // Glowing terminal dot
    const tip = drawn[drawn.length - 1];
    ctx.fillStyle = colorWithAlpha(stroke, 0.28);
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 7, 0, Math.PI * 2);
    ctx.fill();

    if (label && p > 0.6) {
      const lp = clamp((p - 0.6) / 0.35);
      ctx.globalAlpha = lp;
      ctx.font = '700 18px Inter, system-ui, sans-serif';
      const badgeW = Math.max(108, ctx.measureText(label).width + 26);
      const badgeX = clamp(tip.x - badgeW * 0.5, x, x + w - badgeW);
      drawRoundedBox(ctx, badgeX, tip.y - 52, badgeW, 34, 17, { fill: stroke });
      ctx.fillStyle = '#09111f';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, badgeX + badgeW * 0.5, tip.y - 35);
    }
  }
  ctx.restore();
}

/** Animated split-reality Reality vs What-If stage backdrop with moving divider & labels. */
export function drawSplitRealityStage(ctx, w, h, tSec, progress = 1, opts = {}) {
  const {
    leftBg = '#0f172a',
    rightBg = '#1f0b18',
    leftAccent = '#06b6d4',
    rightAccent = '#f43f5e',
    leftLabel = 'REALITY',
    rightLabel = 'WHAT IF',
    vertical = w > h,
  } = opts;
  const p = EASING.entranceSharp(clamp(progress, 0, 1));
  ctx.save();

  ctx.fillStyle = leftBg;
  ctx.fillRect(0, 0, w, h);

  // Subtle moving dot/grid lines on baseline side
  const spacing = 56;
  const shift = (tSec * 16) % spacing;
  ctx.strokeStyle = colorWithAlpha(leftAccent, 0.10);
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = -spacing; y < h + spacing; y += spacing) {
    ctx.beginPath();
    ctx.moveTo(0, y + shift);
    ctx.lineTo(w, y + shift);
    ctx.stroke();
  }

  // Alternate What-If half sweeps in from edge to center
  const splitFrac = lerp(1.0, 0.5, p);
  ctx.save();
  ctx.beginPath();
  if (vertical) {
    const sx = w * splitFrac;
    ctx.rect(sx, 0, w - sx, h);
  } else {
    const sy = h * splitFrac;
    ctx.rect(0, sy, w, h - sy);
  }
  ctx.clip();
  ctx.fillStyle = rightBg;
  ctx.fillRect(0, 0, w, h);

  // Diagonal warning stripes on What-If side
  ctx.strokeStyle = colorWithAlpha(rightAccent, 0.11);
  ctx.lineWidth = 2;
  const stripeOffset = (tSec * 28) % 64;
  for (let d = -h; d < w + h; d += 64) {
    ctx.beginPath();
    ctx.moveTo(d + stripeOffset, 0);
    ctx.lineTo(d + stripeOffset - h * 0.45, h);
    ctx.stroke();
  }
  ctx.restore();

  // Glowing divider line + center VS badge
  ctx.strokeStyle = rightAccent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  if (vertical) {
    const sx = w * splitFrac;
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, h);
  } else {
    const sy = h * splitFrac;
    ctx.moveTo(0, sy);
    ctx.lineTo(w, sy);
  }
  ctx.stroke();

  // Corner pill labels
  const drawTag = (label, tx, ty, accent) => {
    ctx.save();
    ctx.font = '800 22px Inter, system-ui, sans-serif';
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = colorWithAlpha(accent, 0.18);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(tx - tw * 0.5 - 16, ty - 18, tw + 32, 36, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, tx, ty);
    ctx.restore();
  };

  if (vertical) {
    drawTag(leftLabel, w * 0.25, 76, leftAccent);
    drawTag(rightLabel, lerp(w * 1.15, w * 0.75, p), 76, rightAccent);
  } else {
    drawTag(leftLabel, w * 0.5, 96, leftAccent);
    drawTag(rightLabel, w * 0.5, lerp(h * 1.05, h * 0.5 + 48, p), rightAccent);
  }

  ctx.restore();
}

/** Highlighter marker sweep behind keyword text (Vox / editorial punch). */
export function drawHighlightedHeadline(ctx, text, cx, cy, progress, opts = {}) {
  const {
    fontSize = 68,
    textColor = '#f8fafc',
    highlightColor = '#fbbf24',
    highlightTextColor = '#0f172a',
    highlightWord = '',
    font = '800',
  } = opts;
  ctx.save();
  ctx.font = `${font} ${fontSize}px Inter, system-ui, sans-serif`;
  ctx.textBaseline = 'middle';

  const metrics = ctx.measureText(text);
  const startX = cx - metrics.width * 0.5;
  ctx.textAlign = 'left';

  if (highlightWord && text.includes(highlightWord)) {
    const idx = text.indexOf(highlightWord);
    const before = text.slice(0, idx);
    const after = text.slice(idx + highlightWord.length);
    const wBefore = ctx.measureText(before).width;
    const wHi = ctx.measureText(highlightWord).width;
    const sweep = EASING.entranceSharp(clamp(progress, 0, 1));

    // Draw highlighter swipe bar
    const padX = 12;
    const barH = fontSize * 1.12;
    ctx.fillStyle = highlightColor;
    ctx.beginPath();
    ctx.roundRect(startX + wBefore - padX, cy - barH * 0.5, (wHi + padX * 2) * sweep, barH, 10);
    ctx.fill();

    ctx.fillStyle = textColor;
    ctx.fillText(before, startX, cy);
    ctx.fillStyle = sweep > 0.45 ? highlightTextColor : textColor;
    ctx.fillText(highlightWord, startX + wBefore, cy);
    ctx.fillStyle = textColor;
    ctx.fillText(after, startX + wBefore + wHi, cy);
  } else {
    ctx.fillStyle = textColor;
    ctx.fillText(text, startX, cy);
  }
  ctx.restore();
}

// ============================================================================
// 3. SKETCH-NOTEBOOK ENGINE (Tactile Hand-Drawn Paper & Diagrams)
// ============================================================================

export function drawNotebookBackdrop(ctx, w, h, opts = {}) {
  const { paper = '#f7f2e7', grid = 'rgba(59,130,246,0.12)', margin = 'rgba(239,68,68,0.28)' } = opts;
  ctx.save();
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);

  // Dot or ruled lines
  ctx.strokeStyle = grid;
  ctx.lineWidth = 1.5;
  for (let y = 90; y < h; y += 52) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // Vertical margin rule
  ctx.strokeStyle = margin;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(94, 0);
  ctx.lineTo(94, h);
  ctx.stroke();
  ctx.restore();
}

export function drawSketchNode(ctx, x, y, w, h, label, progress, opts = {}) {
  const {
    fill = '#fef3c7',
    stroke = '#1e293b',
    textColor = '#0f172a',
    seed = 19,
    fontSize = 30,
  } = opts;
  const p = clamp(progress, 0, 1);
  if (p <= 0) return;
  const pop = spring(p * 0.55, SPRING_PRESETS.snappy);
  ctx.save();
  ctx.translate(x + w * 0.5, y + h * 0.5);
  ctx.scale(lerp(0.86, 1, pop), lerp(0.86, 1, pop));
  ctx.translate(-w * 0.5, -h * 0.5);

  drawRoughRect(ctx, 0, 0, w, h, { fill, stroke, lineWidth: 3.5, seed, progress: clamp(p * 1.4, 0, 1) });
  if (p > 0.28) {
    ctx.globalAlpha = clamp((p - 0.28) / 0.35, 0, 1);
    ctx.fillStyle = textColor;
    ctx.font = `700 ${fontSize}px "Comic Sans MS", "Segoe Print", cursive, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w * 0.5, h * 0.5);
  }
  ctx.restore();
}

export { drawRoughArrow, drawRoughEllipse, drawRoughLine, drawRoughRect };

// ============================================================================
// 4. COLLAGE-25D ENGINE (Torn Paper, Masking Tape, Halftone, Cutout Parallax)
// ============================================================================

export function drawCollageBackdrop(ctx, w, h, opts = {}) {
  const { bg = '#1e1b18', halftoneAlpha = 0.1 } = opts;
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  drawHalftoneOverlay(ctx, w, h, halftoneAlpha, '#ffffff');
  ctx.restore();
}

/** Draw a torn-edge editorial paper card with realistic shadow and masking tape. */
export function drawTornPaperCard(ctx, x, y, w, h, opts = {}) {
  const {
    fill = '#f5efe2',
    rotDeg = -2,
    seed = 44,
    tape = true,
    tapeColor = 'rgba(250, 224, 145, 0.78)',
  } = opts;
  ctx.save();
  ctx.translate(x + w * 0.5, y + h * 0.5);
  ctx.rotate((rotDeg * Math.PI) / 180);

  const hw = w * 0.5;
  const hh = h * 0.5;
  const buildPath = () => {
    ctx.beginPath();
    const stepsX = 18;
    const stepsY = 14;
    for (let i = 0; i <= stepsX; i++) {
      const px = lerp(-hw, hw, i / stepsX);
      const py = -hh + (seededRnd(seed + 1, i) - 0.5) * 10;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    for (let i = 1; i <= stepsY; i++) {
      const px = hw + (seededRnd(seed + 2, i) - 0.5) * 10;
      const py = lerp(-hh, hh, i / stepsY);
      ctx.lineTo(px, py);
    }
    for (let i = stepsX - 1; i >= 0; i--) {
      const px = lerp(-hw, hw, i / stepsX);
      const py = hh + (seededRnd(seed + 3, i) - 0.5) * 10;
      ctx.lineTo(px, py);
    }
    for (let i = stepsY - 1; i >= 0; i--) {
      const px = -hw + (seededRnd(seed + 4, i) - 0.5) * 10;
      const py = lerp(-hh, hh, i / stepsY);
      ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  ctx.shadowColor = 'rgba(0,0,0,0.42)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = fill;
  buildPath();
  ctx.fill();
  ctx.shadowColor = 'transparent';

  if (tape) {
    ctx.save();
    ctx.translate(0, -hh);
    ctx.rotate(-0.08);
    ctx.fillStyle = tapeColor;
    ctx.fillRect(-52, -16, 104, 30);
    ctx.restore();
  }
  ctx.restore();
}

// ============================================================================
// 5. SPATIAL-3D ENGINE (Crisp Software Perspective 3D Boxes & Depth Layers)
// ============================================================================

export function project3D(pt, cam, w, h, fov = 860) {
  const rx = pt.x - (cam.x ?? 0);
  const ry = pt.y - (cam.y ?? 0);
  const rz = pt.z;

  // Orbit yaw & pitch around target origin BEFORE adding camera distance
  const yaw = ((cam.yawDeg ?? 0) * Math.PI) / 180;
  const pitch = ((cam.pitchDeg ?? 0) * Math.PI) / 180;

  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const x1 = rx * cy - rz * sy;
  const z1 = rx * sy + rz * cy;

  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const y2 = ry * cp - z1 * sp;
  const z2 = ry * sp + z1 * cp;

  const camDist = Math.abs(cam.z ?? -560);
  const depth = Math.max(40, z2 + camDist);
  const scale = fov / depth;
  return { x: w * 0.5 + x1 * scale, y: h * 0.5 + y2 * scale, z: depth, scale };
}

/** Draw a shaded 3D box/slab using painter's-algorithm face sorting (zero WebGL quirks!). */
export function drawBox3D(ctx, center, size, rotDeg, cam, w, h, opts = {}) {
  const {
    color = '#3b82f6',
    topShade = 22,
    sideShade = -28,
    stroke = 'rgba(15, 23, 42, 0.7)',
    lineWidth = 2,
  } = opts;
  const hx = size.w * 0.5;
  const hy = size.h * 0.5;
  const hz = size.d * 0.5;
  const localVerts = [
    { x: -hx, y: -hy, z: -hz }, { x: hx, y: -hy, z: -hz },
    { x: hx, y: hy, z: -hz },   { x: -hx, y: hy, z: -hz },
    { x: -hx, y: -hy, z: hz },  { x: hx, y: -hy, z: hz },
    { x: hx, y: hy, z: hz },    { x: -hx, y: hy, z: hz },
  ];

  const ry = ((rotDeg.y ?? 0) * Math.PI) / 180;
  const rx = ((rotDeg.x ?? 0) * Math.PI) / 180;
  const worldVerts = localVerts.map((v) => {
    const x1 = v.x * Math.cos(ry) - v.z * Math.sin(ry);
    const z1 = v.x * Math.sin(ry) + v.z * Math.cos(ry);
    const y2 = v.y * Math.cos(rx) - z1 * Math.sin(rx);
    const z2 = v.y * Math.sin(rx) + z1 * Math.cos(rx);
    return { x: center.x + x1, y: center.y + y2, z: center.z + z2 };
  });

  const proj = worldVerts.map((v) => project3D(v, cam, w, h));
  const faces = [
    { idx: [0, 1, 2, 3], shade: 0 },       // front
    { idx: [5, 4, 7, 6], shade: -18 },     // back
    { idx: [4, 0, 3, 7], shade: sideShade },
    { idx: [1, 5, 6, 2], shade: sideShade * 0.5 },
    { idx: [4, 5, 1, 0], shade: topShade },
    { idx: [3, 2, 6, 7], shade: -35 },
  ];

  const sorted = faces
    .map((f) => {
      const p0 = proj[f.idx[0]], p1 = proj[f.idx[1]], p2 = proj[f.idx[2]];
      const cross = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
      const avgZ = f.idx.reduce((acc, i) => acc + proj[i].z, 0) / 4;
      return { ...f, cross, avgZ };
    })
    .filter((f) => f.cross > 0)
    .sort((a, b) => b.avgZ - a.avgZ);

  ctx.save();
  for (const f of sorted) {
    ctx.fillStyle = shadeHex3D(color, f.shade);
    ctx.beginPath();
    f.idx.forEach((vi, i) => {
      if (i === 0) ctx.moveTo(proj[vi].x, proj[vi].y);
      else ctx.lineTo(proj[vi].x, proj[vi].y);
    });
    ctx.closePath();
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }
  ctx.restore();
}

function shadeHex3D(hex, delta) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const c = (n) => Math.max(0, Math.min(255, n));
  return `rgb(${c(parseInt(full.slice(0, 2), 16) + delta)},${c(parseInt(full.slice(2, 4), 16) + delta)},${c(parseInt(full.slice(4, 6), 16) + delta)})`;
}

// ============================================================================
// SAFE-ZONE KINETIC CAPTIONS (Word-Synced, High-Contrast, Non-Intrusive)
// ============================================================================

export function drawCaptions(ctx, w, h, phrase, opts = {}) {
  if (!phrase || !phrase.words || phrase.words.length === 0) return;
  const isPortrait = h > w;
  const fontSize = opts.fontSize ?? (isPortrait ? 34 : 30);
  const accentColor = opts.activeColor || '#C084FC';
  const bottomPx = opts.bottomPx ?? (isPortrait ? 396 : 64);

  ctx.save();
  ctx.font = `700 ${fontSize}px 'Plus Jakarta Sans', Inter, system-ui, sans-serif`;
  ctx.textBaseline = 'middle';

  const padX = 24;
  const padY = 14;
  const wordGap = 14;
  const tokPadX = 12;
  const tokPadY = 6;
  const pillRadius = 24;

  const items = phrase.words.map((item, idx) => {
    const label = String(item.word || '').trim();
    const tw = ctx.measureText(label).width;
    const isActive = idx === phrase.activeIndex;
    const isPast = idx < phrase.activeIndex;
    return { label, tw, boxW: tw + tokPadX * 2, isActive, isPast };
  });

  const contentW = items.reduce((sum, it) => sum + it.boxW, 0) + wordGap * Math.max(0, items.length - 1);
  const pillW = Math.min(isPortrait ? 920 : w - 84, contentW + padX * 2);
  const pillH = fontSize + tokPadY * 2 + padY * 2;
  const pillX = (w - pillW) * 0.5;
  const pillY = h - bottomPx - pillH;

  // @zamallrock dark glass caption pill (9:16 Safe-Zone above watermark)
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = 'rgba(10, 6, 22, 0.88)';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, pillRadius);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(216, 180, 254, 0.26)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, pillRadius);
  ctx.stroke();

  const scale = contentW > pillW - padX * 2 ? (pillW - padX * 2) / contentW : 1;
  ctx.save();
  ctx.translate(w * 0.5, pillY + pillH * 0.5);
  ctx.scale(scale, scale);

  let cursorX = -contentW * 0.5;
  for (const it of items) {
    const cx = cursorX + it.boxW * 0.5;
    if (it.isActive) {
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.roundRect(cursorX, -(fontSize * 0.5 + tokPadY), it.boxW, fontSize + tokPadY * 2, 12);
      ctx.fill();
      ctx.font = `800 ${fontSize}px 'Plus Jakarta Sans', Inter, system-ui, sans-serif`;
      ctx.fillStyle = '#070510';
    } else {
      ctx.font = `700 ${fontSize}px 'Plus Jakarta Sans', Inter, system-ui, sans-serif`;
      ctx.fillStyle = it.isPast ? '#F8FAFC' : 'rgba(226, 232, 240, 0.72)';
    }
    ctx.textAlign = 'center';
    ctx.fillText(it.label, cx, 1);
    cursorX += it.boxW + wordGap;
  }

  ctx.restore();
  ctx.restore();
}

// ============================================================================
// SAFE-ZONE BRANDED OUTRO OVERLAY (Topic-Specific CTA Card + Animated Pills)
// ============================================================================

export function drawOutroOverlay(ctx, w, h, localT, duration, cfg = {}) {
  const isPortrait = h > w;
  const handle = cfg.handle || '@zamallrock';
  const kicker = String(cfg.kicker || 'LANJUT EXPLORE').toUpperCase();
  const headline = String(cfg.headline || 'Simpan & Follow');
  const accent = cfg.accent || '#C084FC';
  const pills = Array.isArray(cfg.cta_pills) && cfg.cta_pills.length > 0
    ? cfg.cta_pills.slice(0, 3)
    : ['Simpan', 'Bagikan', `Follow ${handle}`];

  const enterP = clamp(localT / 0.35);
  const easeP = EASING.entranceSharp(enterP);
  const slideY = (1 - easeP) * 34;

  const cardW = isPortrait ? Math.min(896, w - 120) : Math.min(760, w * 0.62);
  const cardH = isPortrait ? 228 : 196;
  const cardX = (w - cardW) * 0.5;
  // Safe-zone: sits cleanly at y ~ 1126..1354 on 1080x1920, above captions (bottom:396) & watermark (bottom:330)
  const cardY = isPortrait ? (h - 566 - cardH) : (h - 190 - cardH);

  ctx.save();
  ctx.globalAlpha = easeP;
  ctx.translate(0, slideY);

  // Soft obsidian glass CTA card with subtle violet rim glow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = 'rgba(11, 10, 20, 0.86)';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 28);
  ctx.fill();
  ctx.restore();

  const rimGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  rimGrad.addColorStop(0, colorWithAlpha(accent, 0.56));
  rimGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.34)');
  rimGrad.addColorStop(1, colorWithAlpha('#9635DA', 0.62));
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 28);
  ctx.stroke();

  // Top kicker flanked by subtle cyan lines
  const cyKicker = cardY + 34;
  ctx.font = `700 ${isPortrait ? 19 : 16}px 'Plus Jakarta Sans', Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const kWidth = ctx.measureText(kicker).width;
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - kWidth * 0.5 - 52, cyKicker);
  ctx.lineTo(w * 0.5 - kWidth * 0.5 - 14, cyKicker);
  ctx.moveTo(w * 0.5 + kWidth * 0.5 + 14, cyKicker);
  ctx.lineTo(w * 0.5 + kWidth * 0.5 + 52, cyKicker);
  ctx.stroke();
  ctx.fillStyle = '#22D3EE';
  ctx.fillText(kicker, w * 0.5, cyKicker);

  // Headline
  const headY = cardY + 86;
  ctx.font = `800 ${isPortrait ? 46 : 38}px 'Bricolage Grotesque', Inter, system-ui, sans-serif`;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(headline, w * 0.5, headY, cardW - 56);

  // Staggered animated CTA pills with glint sweep on primary pill
  const pillFont = isPortrait ? 23 : 19;
  ctx.font = `700 ${pillFont}px 'Plus Jakarta Sans', Inter, system-ui, sans-serif`;
  const pillGap = 14;
  const pillH = isPortrait ? 52 : 44;
  const pillMeta = pills.map((rawLabel, idx) => {
    const label = String(rawLabel || '').trim();
    const isPrimary = idx === pills.length - 1;
    const tw = ctx.measureText(label).width;
    const pw = tw + (isPrimary ? 50 : 40);
    return { label, isPrimary, pw };
  });
  const totalPillsW = pillMeta.reduce((sum, p) => sum + p.pw, 0) + pillGap * Math.max(0, pillMeta.length - 1);
  const pillScale = totalPillsW > cardW - 44 ? (cardW - 44) / totalPillsW : 1;

  ctx.save();
  ctx.translate(w * 0.5, cardY + 158);
  ctx.scale(pillScale, pillScale);

  let px = -totalPillsW * 0.5;
  for (let i = 0; i < pillMeta.length; i++) {
    const pm = pillMeta[i];
    const sp = spring(Math.max(0, localT - (0.14 + i * 0.08)), SPRING_PRESETS.snappy);
    const pAlpha = clamp(sp * 1.15);
    const pY = lerp(16, 0, clamp(sp));
    const pX = px;
    const py = -pillH * 0.5 + pY;

    ctx.save();
    ctx.globalAlpha = easeP * pAlpha;
    ctx.beginPath();
    ctx.roundRect(pX, py, pm.pw, pillH, 999);
    if (pm.isPrimary) {
      const pg = ctx.createLinearGradient(pX, py, pX + pm.pw, py + pillH);
      pg.addColorStop(0, '#690AAE');
      pg.addColorStop(1, '#9635DA');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.78)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Animated glint sweep keeps final tail frames alive and non-frozen
      const glintCycle = ((localT + 0.2) % 1.45) / 1.45;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pX, py, pm.pw, pillH, 999);
      ctx.clip();
      const gx = pX - 40 + glintCycle * (pm.pw + 80);
      const gg = ctx.createLinearGradient(gx - 28, py, gx + 28, py);
      gg.addColorStop(0, 'rgba(255,255,255,0)');
      gg.addColorStop(0.5, 'rgba(255,255,255,0.42)');
      gg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gg;
      ctx.fillRect(gx - 30, py - 4, 60, pillH + 8);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(23, 24, 38, 0.94)';
      ctx.fill();
      ctx.strokeStyle = i === 0 ? 'rgba(192, 132, 252, 0.45)' : 'rgba(34, 211, 238, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pm.label, pX + pm.pw * 0.5, py + pillH * 0.5 + 1);
    ctx.restore();

    px += pm.pw + pillGap;
  }

  ctx.restore();
  ctx.restore();
}

// ============================================================================
// SINGLE-LOOK STYLE HELPERS
// Presets: `boil-line`, `cut-paper`, `tool-reel-host`
// ============================================================================

/** Ruled notebook backdrop with 8 fps quantized boil-line wobble. */
export function drawBoilLineBackdrop(ctx, w, h, tSec, opts = {}) {
  const {
    paper = '#fbf7ec',
    lineColor = 'rgba(143, 201, 232, 0.42)',
    marginColor = 'rgba(240, 112, 90, 0.42)',
    spacing = 58,
    seed = 71,
  } = opts;
  const boilStep = Math.floor(tSec * 8);
  const boilSeed = seed + boilStep * 19;

  ctx.save();
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);

  // Horizontal ruled lines with subtle 8 fps jitter
  for (let y = 140; y < h - 80; y += spacing) {
    drawRoughLine(ctx, 48, y, w - 48, y, {
      stroke: lineColor,
      lineWidth: 2,
      roughness: 0.9,
      seed: boilSeed + y,
      passes: 1,
    });
  }

  // Vertical left margin rule
  drawRoughLine(ctx, 118, 60, 118, h - 60, {
    stroke: marginColor,
    lineWidth: 3,
    roughness: 1.0,
    seed: boilSeed + 999,
    passes: 1,
  });

  // Subtle corner doodle marks
  drawRoughEllipse(ctx, w - 110, 150, 44, 44, {
    stroke: 'rgba(240, 112, 90, 0.35)',
    lineWidth: 2.5,
    roughness: 1.5,
    seed: boilSeed + 311,
  });
  ctx.restore();
}

/** Closed/open shape with offset flat marker fill under quantized 8 fps ink passes. */
export function drawBoilShape(ctx, points, tSec, opts = {}) {
  if (!Array.isArray(points) || points.length < 2) return;
  const {
    fill = null,
    stroke = '#26242b',
    lineWidth = 4,
    offsetX = 7,
    offsetY = 7,
    roughness = 1.8,
    seed = 43,
    closed = true,
  } = opts;
  const boilSeed = seed + Math.floor(tSec * 8) * 19;

  ctx.save();
  if (fill && points.length >= 3) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    points.forEach((pt, idx) => {
      const px = pt.x + offsetX;
      const py = pt.y + offsetY;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    if (closed) ctx.closePath();
    ctx.fill();
  }
  const pathPts = closed ? [...points, points[0]] : points;
  drawRoughPath(ctx, pathPts, {
    stroke,
    lineWidth,
    roughness,
    seed: boilSeed,
    passes: 3,
  });
  ctx.restore();
}

/** Layered matte cut-paper backdrop with irregular bands, hard drop shadows, and grain. */
export function drawCutPaperBackdrop(ctx, w, h, tSec, opts = {}) {
  const {
    sky = '#f3dfbf',
    bands = ['#e9a36b', '#c66d52', '#7c3b3f'],
    seed = 55,
  } = opts;
  ctx.save();
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Scissor-cut paper sun orb
  drawCutPaperCard(ctx, w * 0.68, h * 0.14, 150, 150, {
    fill: '#f2b33d',
    seed: seed + 12,
    jitter: 7,
    shadowOffset: 8,
  });

  // Horizontal layered hills sliding gently with tSec
  const baseYs = [h * 0.56, h * 0.67, h * 0.78];
  bands.forEach((color, idx) => {
    const baseY = baseYs[idx] ?? (h * (0.56 + idx * 0.11));
    const sway = Math.sin(tSec * 0.4 + idx * 1.4) * 6;
    const drawBand = (ox, oy, fillStyle) => {
      ctx.beginPath();
      ctx.moveTo(-20 + ox, h + 20 + oy);
      const segs = 10;
      for (let i = 0; i <= segs; i++) {
        const px = (i / segs) * (w + 40) - 20;
        const wave = Math.sin(i * 0.9 + idx * 2.1) * (24 - idx * 4);
        const rag = (seededRnd(seed + idx * 31, i) - 0.5) * 14;
        ctx.lineTo(px + ox, baseY + wave + rag + sway + oy);
      }
      ctx.lineTo(w + 20 + ox, h + 20 + oy);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
    };
    drawBand(0, -10, 'rgba(35, 24, 24, 0.20)');
    drawBand(0, 0, color);
  });

  // Subtle deterministic paper fibre grain specks
  ctx.fillStyle = 'rgba(38, 26, 20, 0.08)';
  for (let i = 0; i < 65; i++) {
    const gx = seededRnd(seed + 401, i * 2) * w;
    const gy = seededRnd(seed + 401, i * 2 + 1) * h;
    ctx.fillRect(gx, gy, 2.5, 2.5);
  }
  ctx.restore();
}

/** Scissor-cut slightly irregular card with hard directional shadow and optional tape. */
export function drawCutPaperCard(ctx, x, y, w, h, opts = {}) {
  const {
    fill = '#fbf5eb',
    stroke = null,
    lineWidth = 0,
    seed = 29,
    jitter = 4.5,
    shadowOffset = 9,
    shadowColor = 'rgba(26, 20, 18, 0.28)',
    tape = false,
  } = opts;
  const pts = [
    { x: x + (seededRnd(seed, 0) - 0.5) * jitter, y: y + (seededRnd(seed, 1) - 0.5) * jitter },
    { x: x + w * 0.5, y: y + (seededRnd(seed, 2) - 0.5) * jitter },
    { x: x + w + (seededRnd(seed, 3) - 0.5) * jitter, y: y + (seededRnd(seed, 4) - 0.5) * jitter },
    { x: x + w + (seededRnd(seed, 5) - 0.5) * jitter, y: y + h * 0.5 },
    { x: x + w + (seededRnd(seed, 6) - 0.5) * jitter, y: y + h + (seededRnd(seed, 7) - 0.5) * jitter },
    { x: x + w * 0.5, y: y + h + (seededRnd(seed, 8) - 0.5) * jitter },
    { x: x + (seededRnd(seed, 9) - 0.5) * jitter, y: y + h + (seededRnd(seed, 10) - 0.5) * jitter },
    { x: x + (seededRnd(seed, 11) - 0.5) * jitter, y: y + h * 0.5 },
  ];
  const trace = (ox, oy) => {
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x + ox, p.y + oy);
      else ctx.lineTo(p.x + ox, p.y + oy);
    });
    ctx.closePath();
  };

  ctx.save();
  trace(shadowOffset, shadowOffset + 2);
  ctx.fillStyle = shadowColor;
  ctx.fill();

  trace(0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke && lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  if (tape) {
    ctx.save();
    ctx.translate(x + w * 0.5, y - 4);
    ctx.rotate(-0.08);
    ctx.fillStyle = 'rgba(255, 248, 220, 0.72)';
    ctx.fillRect(-38, -11, 76, 22);
    ctx.restore();
  }
  ctx.restore();
}

/** Tool-reel host backdrop with drifting '+' grid, lower floor band, and safe-zone step bar. */
export function drawToolReelStage(
  ctx,
  w,
  h,
  tSec,
  { bg = '#151226', floor = '#0d0a1a', accent = '#9635da', stepIndex = 0, totalSteps = 4, label = '' } = {}
) {
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle drifting plus-sign grid pattern
  const driftX = (tSec * 14) % 92;
  const driftY = (tSec * 9) % 92;
  ctx.strokeStyle = 'rgba(216, 180, 254, 0.11)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let gx = -92; gx < w + 92; gx += 92) {
    for (let gy = -92; gy < h * 0.72; gy += 92) {
      const px = gx + driftX;
      const py = gy + driftY;
      ctx.beginPath();
      ctx.moveTo(px - 7, py);
      ctx.lineTo(px + 7, py);
      ctx.moveTo(px, py - 7);
      ctx.lineTo(px, py + 7);
      ctx.stroke();
    }
  }

  // Lower floor band where cards/host anchor
  ctx.fillStyle = floor;
  ctx.fillRect(0, h * 0.70, w, h * 0.30);
  ctx.fillStyle = colorWithAlpha(accent, 0.45);
  ctx.fillRect(0, h * 0.70, w, 4);

  // Safe-zone top segmented progress bar aligned with zr-motion (portrait y=215px, left=64px, right=88px)
  const isPortrait = h > w;
  const barY = isPortrait ? ZR_PORTRAIT_SAFE_ZONE.top : 54;
  const barLeft = isPortrait ? ZR_PORTRAIT_SAFE_ZONE.left : 64;
  const barRight = isPortrait ? ZR_PORTRAIT_SAFE_ZONE.rightPad : 64;
  const count = Math.max(1, totalSteps);
  const gap = 12;
  const segW = (w - barLeft - barRight - gap * (count - 1)) / count;
  for (let i = 0; i < count; i++) {
    const sx = barLeft + i * (segW + gap);
    const active = i <= stepIndex;
    ctx.fillStyle = active ? accent : 'rgba(248, 250, 252, 0.16)';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(sx, barY, segW, 12, 6);
    ctx.fill();
    ctx.stroke();
  }

  if (label) {
    ctx.font = '800 20px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    const text = String(label).toUpperCase();
    const pw = Math.max(116, ctx.measureText(text).width + 32);
    drawRoundedBox(ctx, barLeft, barY + 26, pw, 36, 18, {
      fill: 'rgba(10, 6, 22, 0.85)',
      stroke: accent,
      lineWidth: 2,
    });
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, barLeft + pw * 0.5, barY + 45);
  }
  ctx.restore();
}

/** Numbered tool/tip card with 6px ink border, hard 12px drop shadow, and optional inner visual. */
export function drawNumberedToolCard(
  ctx,
  x,
  y,
  w,
  h,
  {
    number = '01',
    title = '',
    subtitle = '',
    accent = '#c084fc',
    bg = '#1a1530',
    ink = '#0f172a',
    textColor = '#f8fafc',
    mutedColor = 'rgba(226, 232, 240, 0.78)',
    progress = 1,
    drawVisual = null,
  } = {}
) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.02) return;
  const pop = spring(p * 0.75, SPRING_PRESETS.snappy);
  const scale = lerp(0.88, 1.0, pop);

  ctx.save();
  ctx.translate(x + w * 0.5, y + h * 0.5);
  ctx.scale(scale, scale);
  ctx.globalAlpha = clamp(p * 2.5, 0, 1);

  const rx = -w * 0.5;
  const ry = -h * 0.5;

  // Hard 12px ink offset shadow
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.roundRect(rx + 10, ry + 12, w, h, 24);
  ctx.fill();

  // Main card face
  ctx.fillStyle = bg;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, 24);
  ctx.fill();
  ctx.stroke();

  // Top accent trim
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(rx + 18, ry + 16, 68, 42, 12);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = '800 22px "Bricolage Grotesque", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number), rx + 52, ry + 38);

  // Title & 1-line subtitle
  ctx.textAlign = 'left';
  const textX = rx + 104;
  const textMaxW = w - 128;
  ctx.font = '800 32px "Bricolage Grotesque", Inter, system-ui, sans-serif';
  ctx.fillStyle = textColor;
  ctx.fillText(String(title), textX, ry + 38, textMaxW);

  if (subtitle) {
    ctx.font = '600 22px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.fillStyle = mutedColor;
    ctx.fillText(String(subtitle), rx + 24, ry + 86, w - 48);
  }

  if (typeof drawVisual === 'function') {
    const vy = subtitle ? ry + 114 : ry + 78;
    const vh = Math.max(24, h - (vy - ry) - 18);
    drawVisual(ctx, rx + 20, vy, w - 40, vh);
  }
  ctx.restore();
}
