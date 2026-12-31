/**
 * Reusable Animated Explainer Props & Comic Accents (`props.js`).
 * Every prop derives deterministically from `tSec` / `progress` and attaches cleanly
 * to `rig.armR.end` / `rig.armL.end` or world coordinates.
 */

import { clamp, lerp, seededRnd, spring, SPRING_PRESETS } from './math.js';
import { colorWithAlpha } from './lighting.js';
import { drawRoundedBox } from './styles.js';

/** Glowing lightbulb prop with animated radial rays for eureka / idea beats. */
export function drawLightbulbProp(ctx, x, y, tSec, { scale = 1, lit = 1, color = '#fbbf24' } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (lit > 0.05) {
    const pulse = 1 + Math.sin(tSec * 8) * 0.08;
    const g = ctx.createRadialGradient(0, -10, 4, 0, -10, 72 * pulse);
    g.addColorStop(0, colorWithAlpha(color, 0.52 * lit));
    g.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -10, 72 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Animated rays
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.globalAlpha = clamp(lit);
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * 0.88 + (i / 5) * Math.PI * 0.76;
      const r0 = 28;
      const r1 = 40 + Math.sin(tSec * 10 + i) * 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, -12 + Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, -12 + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Bulb glass
  ctx.fillStyle = lit > 0.3 ? color : '#94a3b8';
  ctx.strokeStyle = '#1a1625';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -12, 18, Math.PI * 0.75, Math.PI * 2.25);
  ctx.quadraticCurveTo(10, 6, 8, 12);
  ctx.lineTo(-8, 12);
  ctx.quadraticCurveTo(-10, 6, -13, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Screw base
  drawRoundedBox(ctx, -8, 12, 16, 11, 3, { fill: '#475569', stroke: '#1a1625', lineWidth: 2.5 });
  ctx.restore();
}

/** Open laptop prop with screen light spill onto character or desk. */
export function drawLaptopProp(ctx, x, y, tSec, { scale = 1, openAmt = 1, screenColor = '#38bdf8', alert = false } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Desk contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 56, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Screen spill glow
  const g = ctx.createRadialGradient(0, -34, 4, 0, -34, 110);
  g.addColorStop(0, colorWithAlpha(alert ? '#fb7185' : screenColor, 0.25));
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, -34, 110, 0, Math.PI * 2);
  ctx.fill();

  // Screen lid tilted back
  ctx.save();
  ctx.translate(-34, 0);
  ctx.rotate(lerp(1.45, -0.18, clamp(openAmt)));
  drawRoundedBox(ctx, 0, -56, 76, 54, 6, { fill: '#1e293b', stroke: '#0f172a', lineWidth: 3 });
  drawRoundedBox(ctx, 5, -51, 66, 44, 3, { fill: alert ? '#4c1d24' : '#0f172a' });
  // Code / task bars on screen
  ctx.fillStyle = alert ? '#fb7185' : screenColor;
  const barW = 24 + Math.sin(tSec * 4) * 10;
  ctx.fillRect(12, -41, barW, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(12, -29, 44, 5);
  ctx.fillRect(12, -19, 30, 5);
  ctx.restore();

  // Base keyboard deck
  drawRoundedBox(ctx, -46, -4, 92, 9, 4, { fill: '#475569', stroke: '#0f172a', lineWidth: 2.5 });
  ctx.restore();
}

/** Coffee mug prop with deterministic rising steam curls. */
export function drawCoffeeMugProp(ctx, x, y, tSec, { scale = 1, mugColor = '#fbbf24' } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Handle
  ctx.strokeStyle = '#1a1625';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(14, 0, 8, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  // Mug body
  drawRoundedBox(ctx, -14, -14, 28, 30, 5, { fill: mugColor, stroke: '#1a1625', lineWidth: 3 });

  // Animated rising steam wisps
  ctx.strokeStyle = 'rgba(255,255,255,0.52)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const phase = (tSec * 0.9 + i * 0.5) % 1;
    const sx = (i === 0 ? -5 : 5) + Math.sin(phase * Math.PI * 2) * 4;
    const sy = -20 - phase * 26;
    ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.7;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + 5, sy - 7, sx - 2, sy - 14);
    ctx.stroke();
  }
  ctx.restore();
}

/** Stopwatch / timer prop with sweeping hand and optional progress arc. */
export function drawStopwatchProp(ctx, x, y, progress, { scale = 1, accent = '#34d399', label = '', labelColor = '#ffffff' } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Top crown button
  drawRoundedBox(ctx, -7, -42, 14, 10, 3, { fill: '#64748b', stroke: '#1a1625', lineWidth: 2.5 });
  // Dial casing
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Progress sweep sector
  const p = clamp(progress, 0, 1);
  if (p > 0) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 22, -Math.PI * 0.5, -Math.PI * 0.5 + p * Math.PI * 2);
    ctx.stroke();
  }

  // Sweeping needle
  const ang = -Math.PI * 0.5 + p * Math.PI * 2;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(ang) * 18, Math.sin(ang) * 18);
  ctx.stroke();

  if (label) {
    ctx.fillStyle = labelColor;
    ctx.font = '800 16px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, 52);
  }
  ctx.restore();
}

/** Hourglass prop with sand draining from top bulb to bottom bulb over `progress` in [0, 1]. */
export function drawHourglassProp(ctx, x, y, progress, { scale = 1, sandColor = '#fbbf24' } = {}) {
  const p = clamp(progress, 0, 1);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Frame caps
  drawRoundedBox(ctx, -26, -42, 52, 9, 4, { fill: '#475569', stroke: '#1a1625', lineWidth: 2.5 });
  drawRoundedBox(ctx, -26, 33, 52, 9, 4, { fill: '#475569', stroke: '#1a1625', lineWidth: 2.5 });

  // Glass outline
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-20, -33);
  ctx.lineTo(20, -33);
  ctx.lineTo(4, 0);
  ctx.lineTo(20, 33);
  ctx.lineTo(-20, 33);
  ctx.lineTo(-4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top & bottom sand
  ctx.fillStyle = sandColor;
  const topFrac = 1 - p;
  if (topFrac > 0.04) {
    const ty = lerp(-4, -30, topFrac);
    const tw = lerp(4, 17, topFrac);
    ctx.beginPath();
    ctx.moveTo(-tw, ty);
    ctx.lineTo(tw, ty);
    ctx.lineTo(2, -3);
    ctx.lineTo(-2, -3);
    ctx.closePath();
    ctx.fill();
  }
  if (p > 0.02) {
    const by = lerp(31, 8, p);
    ctx.beginPath();
    ctx.moveTo(-17, 31);
    ctx.lineTo(17, 31);
    ctx.lineTo(2, by);
    ctx.lineTo(-2, by);
    ctx.closePath();
    ctx.fill();
  }
  // Thin falling stream
  if (p < 0.96) {
    ctx.fillRect(-1.5, -2, 3, 33);
  }
  ctx.restore();
}

/** Crisp comic speech/thought pill anchored cleanly next to a character's head. */
export function drawSpeechBubble(ctx, x, y, text, progress, { bg = '#ffffff', ink = '#1a1625', tailLeft = true } = {}) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.02) return;
  ctx.save();
  ctx.font = '800 28px Inter, system-ui, sans-serif';
  const tw = Math.max(120, ctx.measureText(text).width + 44);
  const th = 58;
  ctx.translate(x, y);
  ctx.scale(p, p);

  drawRoundedBox(ctx, -tw * 0.5, -th * 0.5, tw, th, 20, { fill: bg, stroke: ink, lineWidth: 3.5 });
  ctx.fillStyle = bg;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  const tx = tailLeft ? -tw * 0.25 : tw * 0.25;
  ctx.moveTo(tx - 10, th * 0.5 - 2);
  ctx.lineTo(tx + (tailLeft ? -22 : 22), th * 0.5 + 18);
  ctx.lineTo(tx + 10, th * 0.5 - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

/** Spiky comic starburst badge with bold impact word ("PING!", "DOPAMIN!", etc.). */
export function drawComicBurst(
  ctx,
  x,
  y,
  tSec,
  { scale = 1, text = '', fill = '#fbbf24', stroke = '#0f172a', textColor = '#0f172a', rays = 10, progress = 1 } = {}
) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.02) return;
  const pop = spring(p * 0.65, SPRING_PRESETS.snappy);
  const pulse = 1 + Math.sin(tSec * 12) * 0.04;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * pop * pulse, scale * pop * pulse);
  ctx.rotate(Math.sin(tSec * 4) * 0.04);

  const labelText = text ? String(text).toUpperCase() : '';
  let outerR = 58;
  let innerR = 36;
  if (labelText) {
    ctx.font = '800 21px "Bricolage Grotesque", Inter, system-ui, sans-serif';
    const tw = ctx.measureText(labelText).width;
    innerR = Math.max(36, tw * 0.62 + 12);
    outerR = Math.max(58, innerR * 1.48);
  }
  ctx.beginPath();
  for (let i = 0; i < rays * 2; i++) {
    const a = (i / (rays * 2)) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r * 0.68;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.stroke();

  if (labelText) {
    ctx.fillStyle = textColor;
    ctx.font = '800 21px "Bricolage Grotesque", Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, 0, 1);
  }
  ctx.restore();
}

/** Animated cartoon sweat drop with bold outline sliding gently down. */
export function drawSweatDrop(ctx, x, y, tSec, { scale = 1, color = '#38bdf8', stroke = '#0f172a' } = {}) {
  const slide = (tSec * 0.9) % 1;
  const dy = Math.sin(slide * Math.PI) * 14;
  ctx.save();
  ctx.translate(x, y + dy);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.bezierCurveTo(14, -2, 13, 14, 0, 16);
  ctx.bezierCurveTo(-13, 14, -14, -2, 0, -18);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(-4, 2, 2.8, 5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Manga/anime radial speed lines around periphery while keeping center clean. */
export function drawSpeedLines(
  ctx,
  w,
  h,
  tSec,
  { color = 'rgba(255,255,255,0.22)', count = 28, innerRadius = 0.34, alpha = 0.7, cx = null, cy = null } = {}
) {
  const originX = cx !== null ? cx : w * 0.5;
  const originY = cy !== null ? cy : h * 0.43;
  const maxR = Math.hypot(w, h) * 0.62;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const jitter = Math.sin(tSec * 15 + i * 2.7) * 0.03;
    const ang = (i / count) * Math.PI * 2 + jitter;
    const r0 = maxR * (innerRadius + ((Math.sin(tSec * 18 + i * 1.9) + 1) * 0.04));
    const r1 = maxR * (0.94 + (i % 3) * 0.04);
    ctx.lineWidth = (i % 3 === 0 ? 5.5 : 2.8);
    ctx.beginPath();
    ctx.moveTo(originX + Math.cos(ang) * r0, originY + Math.sin(ang) * r0);
    ctx.lineTo(originX + Math.cos(ang) * r1, originY + Math.sin(ang) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

/** Bouncing notification pills springing outward from a phone or head. */
export function drawNotifFlood(ctx, x, y, tSec, progress, { count = 4, scale = 1 } = {}) {
  const labels = ['+1', '9+', 'PING', 'DM', 'NEW'];
  const colors = ['#ef4444', '#8b5cf6', '#f43f5e', '#ec4899', '#ef4444'];
  const p = clamp(progress, 0, 1);
  if (p <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  for (let i = 0; i < Math.min(count, labels.length); i++) {
    const sp = spring(Math.max(0, p * 1.15 - i * 0.14), SPRING_PRESETS.snappy);
    if (sp <= 0.02) continue;
    const ang = -Math.PI * 0.8 + (i / Math.max(1, count - 1)) * Math.PI * 0.65;
    const dist = lerp(16, 78 + (i % 2) * 28, sp);
    const bob = Math.sin(tSec * 5.2 + i * 1.5) * 6;
    const bx = Math.cos(ang) * dist;
    const by = Math.sin(ang) * dist + bob;
    const lbl = labels[i];
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(sp, sp);
    ctx.font = '800 18px Inter, system-ui, sans-serif';
    const pw = Math.max(46, ctx.measureText(lbl).width + 20);
    drawRoundedBox(ctx, -pw * 0.5, -18, pw, 36, 18, { fill: colors[i], stroke: '#0f172a', lineWidth: 3 });
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lbl, 0, 1);
    ctx.restore();
  }
  ctx.restore();
}

/** Bold ink-toon cartoon brain with pulsing lobes and animated dopamine sparks. */
export function drawCartoonBrain(
  ctx,
  x,
  y,
  tSec,
  progress,
  { scale = 1, sparkColor = '#fbbf24', bodyColor = '#f472b6' } = {}
) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.02) return;
  const pop = spring(p * 0.7, SPRING_PRESETS.snappy);
  const pulse = 1 + Math.sin(tSec * 7.5) * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * pop * pulse, scale * pop * pulse);

  // Brain glow halo
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 74);
  glow.addColorStop(0, colorWithAlpha(sparkColor, 0.35));
  glow.addColorStop(1, colorWithAlpha(sparkColor, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();

  // Left & right lobes
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-20, -10, 24, Math.PI * 0.4, Math.PI * 1.6);
  ctx.arc(0, -24, 22, Math.PI * 0.9, Math.PI * 2.1);
  ctx.arc(20, -10, 24, Math.PI * 1.4, Math.PI * 0.6);
  ctx.arc(16, 14, 20, -0.3, Math.PI * 0.95);
  ctx.arc(-16, 14, 20, Math.PI * 0.05, Math.PI * 1.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner gyri squiggles
  ctx.strokeStyle = '#831843';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -32);
  ctx.lineTo(-2, 26);
  ctx.moveTo(-24, -8);
  ctx.quadraticCurveTo(-12, -2, -16, 12);
  ctx.moveTo(24, -8);
  ctx.quadraticCurveTo(12, -2, 16, 12);
  ctx.stroke();

  // Dopamine lightning sparks
  ctx.fillStyle = sparkColor;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI * 0.8 + i * Math.PI * 0.42 + Math.sin(tSec * 6 + i) * 0.14;
    const dist = 48 + Math.sin(tSec * 9 + i) * 6;
    ctx.save();
    ctx.translate(Math.cos(a) * dist, Math.sin(a) * dist);
    ctx.rotate(a + Math.PI * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(7, -1);
    ctx.lineTo(1, 0);
    ctx.lineTo(6, 13);
    ctx.lineTo(-7, 2);
    ctx.lineTo(-1, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** Bold ink-toon wall clock showing elapsed time wedge filling red + sweeping minute hand. */
export function drawWallClockProp(
  ctx,
  x,
  y,
  progress,
  { scale = 1, elapsedFrac = 0.33, accent = '#ef4444', label = '' } = {}
) {
  const p = clamp(progress, 0, 1);
  const wedge = p * clamp(elapsedFrac, 0, 1);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Outer bezel + shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.arc(0, 6, 56, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Red elapsed time wedge (starts at 12 o'clock)
  if (wedge > 0.005) {
    ctx.fillStyle = colorWithAlpha(accent, 0.78);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 44, -Math.PI * 0.5, -Math.PI * 0.5 + wedge * Math.PI * 2);
    ctx.closePath();
    ctx.fill();
  }

  // Hour tick marks
  ctx.strokeStyle = '#0f172a';
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 37, Math.sin(a) * 37);
    ctx.lineTo(Math.cos(a) * 46, Math.sin(a) * 46);
    ctx.stroke();
  }

  // Minute hand sweeping to elapsed wedge + slow hour hand
  const minAng = -Math.PI * 0.5 + wedge * Math.PI * 2;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(minAng) * 36, Math.sin(minAng) * 36);
  ctx.stroke();

  const hrAng = -Math.PI * 0.5 + (10 / 12) * Math.PI * 2 + wedge * 0.2;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(hrAng) * 23, Math.sin(hrAng) * 23);
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();

  if (label) {
    ctx.font = '800 18px Inter, system-ui, sans-serif';
    const tw = Math.max(84, ctx.measureText(label).width + 24);
    drawRoundedBox(ctx, -tw * 0.5, 58, tw, 30, 15, { fill: accent, stroke: '#0f172a', lineWidth: 2.5 });
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 74);
  }
  ctx.restore();
}

/** Cozy cartoon bed prop for furnished bedroom stages. */
export function drawBedProp(ctx, x, y, w, h, { blanket = '#6d28d9', pillow = '#f8fafc', frame = '#334155' } = {}) {
  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h + 4, w * 0.54, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Headboard
  drawRoundedBox(ctx, x, y - h * 0.55, 22, h * 1.55, 6, { fill: frame, stroke: '#0f172a', lineWidth: 3 });
  // Mattress
  drawRoundedBox(ctx, x + 16, y + h * 0.1, w - 16, h * 0.62, 10, { fill: '#e2e8f0', stroke: '#0f172a', lineWidth: 3 });
  // Pillow
  drawRoundedBox(ctx, x + 28, y - h * 0.08, w * 0.24, h * 0.28, 12, { fill: pillow, stroke: '#0f172a', lineWidth: 2.5 });
  // Blanket
  drawRoundedBox(ctx, x + w * 0.30, y + h * 0.04, w * 0.70, h * 0.68, 12, { fill: blanket, stroke: '#0f172a', lineWidth: 3 });
  // Blanket stripe fold
  ctx.fillStyle = 'rgba(192, 132, 252, 0.55)';
  ctx.fillRect(x + w * 0.30, y + h * 0.14, 22, h * 0.56);
  // Base bed frame
  drawRoundedBox(ctx, x + 12, y + h * 0.65, w - 12, h * 0.35, 5, { fill: frame, stroke: '#0f172a', lineWidth: 3 });
  ctx.restore();
}

/** Cartoon bookshelf prop for furnished study/room stages. */
export function drawBookshelfProp(ctx, x, y, w, h, opts = {}) {
  const { frame = '#2e2438', stroke = '#0f172a' } = opts;
  const bookColors = ['#a855f7', '#38bdf8', '#fbbf24', '#fb7185', '#34d399', '#818cf8'];
  ctx.save();
  drawRoundedBox(ctx, x, y, w, h, 8, { fill: frame, stroke, lineWidth: 3 });
  const rows = 3;
  const rowH = (h - 24) / rows;
  for (let r = 0; r < rows; r++) {
    const sy = y + 12 + r * rowH + rowH - 8;
    ctx.fillStyle = '#191321';
    ctx.fillRect(x + 10, y + 12 + r * rowH, w - 20, rowH - 8);
    // Books on shelf
    let bx = x + 16;
    let bi = r * 3;
    while (bx < x + w - 28) {
      const bw = 12 + (bi % 3) * 5;
      const bh = rowH * (0.58 + (bi % 4) * 0.08);
      drawRoundedBox(ctx, bx, sy - bh, bw, bh, 2, { fill: bookColors[bi % bookColors.length], stroke, lineWidth: 1.8 });
      bx += bw + 4;
      bi++;
    }
    ctx.fillStyle = '#47365a';
    ctx.fillRect(x + 6, sy, w - 12, 7);
  }
  ctx.restore();
}

/** Tilted inked manga/comic cutaway panel so close-up inserts animate inside the cartoon scene. */
export function drawComicPanelCutaway(
  ctx,
  x,
  y,
  w,
  h,
  progress,
  drawContent,
  { rotDeg = 2.5, bg = '#1e1b4b', border = '#0f172a', accent = '#c084fc', label = '' } = {}
) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.02) return;
  const pop = spring(p * 0.72, SPRING_PRESETS.snappy);
  ctx.save();
  ctx.translate(x + w * 0.5, y + h * 0.5);
  ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.scale(lerp(0.65, 1, pop), lerp(0.65, 1, pop));

  // Hard comic drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.beginPath();
  ctx.roundRect(-w * 0.5 + 8, -h * 0.5 + 10, w, h, 18);
  ctx.fill();

  // Panel frame + clipped interior
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 18);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();
  if (typeof drawContent === 'function') {
    drawContent(ctx, w, h);
  }
  ctx.restore();

  // Bold comic outer border & accent rim
  ctx.strokeStyle = border;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 18);
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5 + 4, -h * 0.5 + 4, w - 8, h - 8, 14);
  ctx.stroke();

  if (label) {
    ctx.font = '800 17px Inter, system-ui, sans-serif';
    const tw = Math.max(96, ctx.measureText(label).width + 24);
    drawRoundedBox(ctx, -tw * 0.5, -h * 0.5 - 16, tw, 30, 8, { fill: accent, stroke: border, lineWidth: 3 });
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.toUpperCase(), 0, -h * 0.5 - 1);
  }
  ctx.restore();
}

// ============================================================================
// VECTOR INK-TOON VFX
// ============================================================================

function _drawSparkStar(ctx, x, y, r, fill, stroke = '#0f172a') {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.36;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(1.4, r * 0.16);
    ctx.stroke();
  }
  ctx.restore();
}

/** Spring-launched exclamation mark (!) with surprise radial flick ticks and star sparkles. */
export function drawExclamationPop(
  ctx,
  x,
  y,
  tSec,
  progress,
  { scale = 1, fill = '#fbbf24', stroke = '#0f172a', accent = '#ffffff' } = {}
) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.02) return;
  const sp = spring(p * 0.9, SPRING_PRESETS.bouncy);
  const overshoot = sp - 1;
  const sx = clamp(1 - overshoot * 0.55, 0.72, 1.35) * Math.min(1, p * 5);
  const sy = clamp(1 + overshoot * 0.65, 0.72, 1.42) * Math.min(1, p * 5);
  const wob = Math.exp(-p * 3.8) * Math.sin(p * 20) * 0.22;
  const liftY = lerp(28, 0, clamp(sp));

  ctx.save();
  ctx.translate(x, y + liftY);
  ctx.scale(scale, scale);

  // Radial surprise flick ticks on both sides
  const tickFade = Math.sin(clamp(p / 0.8, 0, 1) * Math.PI);
  if (tickFade > 0.05) {
    ctx.save();
    ctx.globalAlpha = tickFade;
    ctx.strokeStyle = fill;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const ang = -Math.PI * 0.5 + side * (0.58 + i * 0.40);
        const r0 = 36 + p * 18;
        const len = (i === 1 ? 22 : 16) * tickFade;
        ctx.lineWidth = i === 1 ? 5.5 : 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r0, -28 + Math.sin(ang) * r0);
        ctx.lineTo(Math.cos(ang) * (r0 + len), -28 + Math.sin(ang) * (r0 + len));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Exclamation bar + dot with bold cartoon outline
  ctx.save();
  ctx.rotate(wob);
  ctx.scale(sx, sy);

  // Tapered bar
  ctx.beginPath();
  ctx.moveTo(-11, -56);
  ctx.quadraticCurveTo(0, -64, 11, -56);
  ctx.lineTo(6.5, -16);
  ctx.quadraticCurveTo(0, -11, -6.5, -16);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 4.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Inner specular highlight
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.moveTo(-4, -50);
  ctx.lineTo(-2.5, -24);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Dot
  ctx.beginPath();
  ctx.arc(0, 2, 9.5, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();

  // Deterministic sparkle pops
  if (p > 0.16 && p < 0.92) {
    const spFade = Math.sin(((p - 0.16) / 0.76) * Math.PI);
    _drawSparkStar(ctx, -28, -54 + Math.sin(tSec * 8) * 3, 10 * spFade, accent, stroke);
    _drawSparkStar(ctx, 28, -22 - Math.cos(tSec * 7) * 3, 8 * spFade, fill, stroke);
  }
  ctx.restore();
}

/** Deterministic seeded confetti burst with ballistic arc, gravity, and spinning ribbons. */
export function drawConfettiBurst(
  ctx,
  x,
  y,
  tSec,
  progress,
  { scale = 1, count = 22, seed = 41, colors = ['#c084fc', '#22d3ee', '#fbbf24', '#fb7185', '#34d399'] } = {}
) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.01) return;
  const fade = p > 0.72 ? clamp((1 - p) / 0.28, 0, 1) : 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = fade;

  for (let i = 0; i < count; i++) {
    const r0 = seededRnd(seed, i * 5);
    const r1 = seededRnd(seed, i * 5 + 1);
    const r2 = seededRnd(seed, i * 5 + 2);
    const r3 = seededRnd(seed, i * 5 + 3);
    const r4 = seededRnd(seed, i * 5 + 4);

    const ang = -Math.PI * 0.5 + (r0 - 0.5) * Math.PI * 1.45;
    const speed = 150 + r1 * 210;
    const drag = 1 - Math.exp(-p * 2.6);
    const px = Math.cos(ang) * speed * drag * 0.85 + Math.sin(tSec * 4 + r2 * 8) * 14 * p;
    const py = Math.sin(ang) * speed * drag * 0.85 + 260 * p * p;
    const spin = r3 * Math.PI * 2 + p * (4 + r4 * 6) * (i % 2 === 0 ? 1 : -1);
    const flip = Math.max(0.28, Math.abs(Math.cos(spin * 1.3)));
    const pw = 12 + r2 * 10;
    const ph = (6 + r1 * 5) * flip;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(spin);
    ctx.fillStyle = colors[i % colors.length];
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8;
    if (i % 4 === 0) {
      _drawSparkStar(ctx, 0, 0, 8, colors[i % colors.length], '#0f172a');
    } else {
      ctx.beginPath();
      ctx.roundRect(-pw * 0.5, -ph * 0.5, pw, ph, 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

/** Expanding shockwave ring, radial impact spikes, and 4-point cartoon stars. */
export function drawImpactSparks(
  ctx,
  x,
  y,
  tSec,
  progress,
  { scale = 1, color = '#fbbf24', accent = '#c084fc', stroke = '#0f172a', rays = 8 } = {}
) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.01 || p >= 0.99) return;
  const expand = 1 - Math.pow(1 - p, 3);
  const fade = clamp(1 - Math.pow(p, 1.5), 0, 1);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = fade;

  // Shockwave ring
  const ringR = lerp(14, 92, expand);
  ctx.strokeStyle = accent;
  ctx.lineWidth = lerp(9, 2, expand);
  ctx.beginPath();
  ctx.arc(0, 0, ringR, 0, Math.PI * 2);
  ctx.stroke();

  // Radial impact spikes
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + Math.sin(tSec * 2 + i) * 0.06;
    const r0 = lerp(16, 56, expand);
    const r1 = r0 + lerp(30, 10, expand) * (i % 2 === 0 ? 1.18 : 0.78);
    ctx.lineWidth = i % 2 === 0 ? 6 : 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();
  }

  // Outer cartoon stars
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI * 0.75 + i * 2.1 + expand * 0.35;
    const dist = lerp(24, 96, expand);
    _drawSparkStar(ctx, Math.cos(a) * dist, Math.sin(a) * dist, lerp(12, 4, p), i === 1 ? '#ffffff' : color, stroke);
  }
  ctx.restore();
}
