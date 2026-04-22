import type { RenderContext } from '../render';
import { rngRange, rngInt } from '../lib/prng';
import { drawGlyph } from '../lib/glyph';

export function renderCelestial(rc: RenderContext) {
  const { ctx, width, height, rng, noise, palette, theme, zone } = rc;

  // Central orb position
  const orbX = zone.x + zone.w * rngRange(rng, 0.3, 0.7);
  const orbY = zone.y + zone.h * rngRange(rng, 0.3, 0.7);
  const orbR = rngRange(rng, 30, 70);

  // Star field
  const starCount = rngInt(rng, 150, 350);
  const stars: { x: number; y: number; brightness: number; size: number }[] = [];

  for (let i = 0; i < starCount; i++) {
    stars.push({
      x: zone.x + rng() * zone.w,
      y: zone.y + rng() * zone.h,
      brightness: rngRange(rng, 0.1, 0.8),
      size: rngRange(rng, 0.5, 2.5),
    });
  }

  // Draw stars
  for (const star of stars) {
    const color = palette.colors[Math.floor(rng() * palette.colors.length)];
    ctx.save();
    ctx.globalAlpha = star.brightness;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();

    // Star glow
    if (star.size > 1.5) {
      const glow = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, star.size * 4);
      glow.addColorStop(0, color);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = star.brightness * 0.2;
      ctx.fillStyle = glow;
      ctx.fillRect(star.x - star.size * 4, star.y - star.size * 4, star.size * 8, star.size * 8);
    }
    ctx.restore();
  }

  // Constellation lines — connect nearby stars
  const constellationGroups = rngInt(rng, 4, 8);
  ctx.save();
  ctx.strokeStyle = palette.colors[0];
  ctx.globalAlpha = 0.12;
  ctx.lineWidth = 0.6;

  const used = new Set<number>();
  for (let g = 0; g < constellationGroups; g++) {
    const startIdx = rngInt(rng, 0, stars.length);
    if (used.has(startIdx)) continue;

    ctx.beginPath();
    ctx.moveTo(stars[startIdx].x, stars[startIdx].y);
    used.add(startIdx);

    let current = startIdx;
    const lineCount = rngInt(rng, 2, 6);
    for (let l = 0; l < lineCount; l++) {
      // Find nearest unused star
      let nearest = -1;
      let nearestDist = Infinity;
      for (let s = 0; s < stars.length; s++) {
        if (used.has(s)) continue;
        const dx = stars[s].x - stars[current].x;
        const dy = stars[s].y - stars[current].y;
        const dist = dx * dx + dy * dy;
        if (dist < nearestDist && dist < (200 * 200)) {
          nearestDist = dist;
          nearest = s;
        }
      }
      if (nearest === -1) break;
      ctx.lineTo(stars[nearest].x, stars[nearest].y);
      used.add(nearest);
      current = nearest;
    }
    ctx.stroke();
  }
  ctx.restore();

  // Orbital ellipses
  const orbitCount = rngInt(rng, 3, 7);
  ctx.save();
  ctx.lineWidth = 0.8;

  for (let i = 0; i < orbitCount; i++) {
    const rx = rngRange(rng, 60, 300);
    const ry = rngRange(rng, 30, 150);
    const rotation = rng() * Math.PI;
    const color = palette.colors[rngInt(rng, 0, palette.colors.length)];

    ctx.strokeStyle = color;
    ctx.globalAlpha = rngRange(rng, 0.06, 0.2);
    ctx.beginPath();
    ctx.ellipse(orbX, orbY, rx, ry, rotation, 0, Math.PI * 2);
    ctx.stroke();

    // Small body on orbit
    if (rng() > 0.4) {
      const angle = rng() * Math.PI * 2;
      const bx = orbX + Math.cos(angle) * rx * Math.cos(rotation) - Math.sin(angle) * ry * Math.sin(rotation);
      const by = orbY + Math.cos(angle) * rx * Math.sin(rotation) + Math.sin(angle) * ry * Math.cos(rotation);
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(bx, by, rngRange(rng, 2, 5), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Fibonacci golden spiral
  ctx.save();
  ctx.strokeStyle = palette.colors[2 % palette.colors.length];
  ctx.globalAlpha = 0.1;
  ctx.lineWidth = 1;
  ctx.beginPath();

  const phi = (1 + Math.sqrt(5)) / 2;
  const spiralScale = rngRange(rng, 0.5, 2);
  for (let t = 0; t < 800; t++) {
    const theta = t * 0.05;
    const r = spiralScale * Math.pow(phi, theta / (2 * Math.PI)) * 2;
    const sx = orbX + r * Math.cos(theta);
    const sy = orbY + r * Math.sin(theta);
    if (t === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
    if (r > Math.max(zone.w, zone.h)) break;
  }
  ctx.stroke();
  ctx.restore();

  // Central orb with radial glow
  const orbGrad = ctx.createRadialGradient(orbX, orbY, 0, orbX, orbY, orbR * 4);
  const orbColor = palette.colors[1];
  orbGrad.addColorStop(0, orbColor);
  orbGrad.addColorStop(0.3, orbColor + '80');
  orbGrad.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Inner orb
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = orbColor;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
  ctx.fill();

  // Radial rays
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = orbColor;
  ctx.lineWidth = 0.5;
  const rayCount = rngInt(rng, 12, 24);
  for (let i = 0; i < rayCount; i++) {
    const angle = (i / rayCount) * Math.PI * 2 + rng() * 0.1;
    const rayLen = rngRange(rng, orbR * 3, orbR * 8);
    ctx.beginPath();
    ctx.moveTo(orbX + Math.cos(angle) * orbR, orbY + Math.sin(angle) * orbR);
    ctx.lineTo(orbX + Math.cos(angle) * rayLen, orbY + Math.sin(angle) * rayLen);
    ctx.stroke();
  }
  ctx.restore();

  // Glyphs along spiral and constellation lines
  const glyphCount = rngInt(rng, 6, 12);
  for (let i = 0; i < glyphCount; i++) {
    const theta = rng() * 20;
    const r = spiralScale * Math.pow(phi, theta / (2 * Math.PI)) * 2;
    const gx = orbX + r * Math.cos(theta) + (rng() - 0.5) * 40;
    const gy = orbY + r * Math.sin(theta) + (rng() - 0.5) * 40;

    if (gx < zone.x || gx > zone.x + zone.w || gy < zone.y || gy > zone.y + zone.h) continue;

    drawGlyph(ctx, gx, gy, rngRange(rng, 20, 55), Math.floor(rng() * 24), rng() * Math.PI * 2, {
      color: palette.colors[Math.floor(rng() * palette.colors.length)],
      opacity: rngRange(rng, 0.08, 0.22),
      strokeWidth: 1,
    });
  }
}
