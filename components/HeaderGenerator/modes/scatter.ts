import type { RenderContext } from '../render';
import { rngRange, rngInt } from '../lib/prng';
import { makeOctaveNoise } from '../lib/noise';
import { drawGlyph } from '../lib/glyph';

export function renderScatter(rc: RenderContext) {
  const { ctx, width, height, rng, noise, palette, theme, zone } = rc;

  const octNoise = makeOctaveNoise(noise, 4, 2.0, 0.5);
  const freq = rngRange(rng, 0.002, 0.006);
  const offsetX = rng() * 1000;
  const offsetY = rng() * 1000;

  // Poisson-ish stipple placement with density driven by noise
  const dotCount = rngInt(rng, 4000, 9000);
  const maxRadius = rngRange(rng, 3, 6);
  const minRadius = 0.4;

  // Pre-compute density field at coarse resolution for rejection sampling
  const densityW = 100;
  const densityH = Math.round((height / width) * densityW);
  const density = new Float32Array(densityW * densityH);
  for (let dy = 0; dy < densityH; dy++) {
    for (let dx = 0; dx < densityW; dx++) {
      const nx = (dx / densityW) * width;
      const ny = (dy / densityH) * height;
      density[dy * densityW + dx] = octNoise(nx * freq + offsetX, ny * freq + offsetY);
    }
  }

  // Place dots via weighted rejection sampling
  const dots: { x: number; y: number; r: number; colorIdx: number }[] = [];

  for (let i = 0; i < dotCount * 3 && dots.length < dotCount; i++) {
    const x = zone.x + rng() * zone.w;
    const y = zone.y + rng() * zone.h;

    // Sample density
    const dx = Math.floor((x / width) * densityW);
    const dy = Math.floor((y / height) * densityH);
    const di = Math.max(0, Math.min(densityW * densityH - 1, dy * densityW + dx));
    const d = density[di];

    // Accept with probability proportional to density
    if (rng() < d * 0.8 + 0.1) {
      const r = minRadius + d * (maxRadius - minRadius);
      dots.push({
        x, y, r,
        colorIdx: Math.floor(rng() * palette.colors.length),
      });
    }
  }

  // Sort by size (draw large dots first)
  dots.sort((a, b) => b.r - a.r);

  // Draw dots
  for (const dot of dots) {
    const color = palette.colors[dot.colorIdx];
    ctx.save();
    ctx.globalAlpha = rngRange(rng, 0.3, 0.85);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Secondary layer: tiny highlight dots
  const highlightCount = rngInt(rng, 500, 1500);
  ctx.save();
  ctx.fillStyle = theme.isLight ? '#1a1a1a' : '#ffffff';
  for (let i = 0; i < highlightCount; i++) {
    const x = zone.x + rng() * zone.w;
    const y = zone.y + rng() * zone.h;
    const dx = Math.floor((x / width) * densityW);
    const dy = Math.floor((y / height) * densityH);
    const di = Math.max(0, Math.min(densityW * densityH - 1, dy * densityW + dx));
    const d = density[di];
    if (d > 0.6) {
      ctx.globalAlpha = rngRange(rng, 0.05, 0.15);
      ctx.beginPath();
      ctx.arc(x, y, rngRange(rng, 0.3, 1), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Density contour lines (faint)
  ctx.save();
  ctx.strokeStyle = theme.isLight ? 'rgba(30,30,30,0.06)' : 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 0.5;
  const contours = [0.3, 0.5, 0.7];
  for (const thresh of contours) {
    ctx.beginPath();
    for (let dy = 1; dy < densityH - 1; dy++) {
      for (let dx = 1; dx < densityW - 1; dx++) {
        const v = density[dy * densityW + dx];
        const vr = density[dy * densityW + dx + 1];
        if ((v - thresh) * (vr - thresh) < 0) {
          const px = (dx / densityW) * width;
          const py = (dy / densityH) * height;
          ctx.moveTo(px, py);
          ctx.lineTo(px, py + (height / densityH));
        }
      }
    }
    ctx.stroke();
  }
  ctx.restore();

  // Glyphs built from dots (larger, sparser marks)
  const glyphCount = rngInt(rng, 4, 8);
  for (let i = 0; i < glyphCount; i++) {
    const gx = zone.x + rng() * zone.w;
    const gy = zone.y + rng() * zone.h;
    drawGlyph(ctx, gx, gy, rngRange(rng, 35, 80), Math.floor(rng() * 24), rng() * Math.PI * 2, {
      color: palette.colors[Math.floor(rng() * palette.colors.length)],
      opacity: rngRange(rng, 0.06, 0.15),
      strokeWidth: 1.5,
    });
  }
}
