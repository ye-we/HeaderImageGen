import type { RenderContext } from '../render';
import { rngRange, rngInt } from '../lib/prng';
import { makeGradient } from '../lib/palettes';
import { drawGlyph } from '../lib/glyph';

export function renderInterference(rc: RenderContext) {
  const { ctx, width, height, rng, palette, theme, zone } = rc;

  // Wave sources
  const sourceCount = rngInt(rng, 5, 9);
  const sources: { x: number; y: number; freq: number; phase: number; amp: number }[] = [];

  for (let i = 0; i < sourceCount; i++) {
    sources.push({
      x: zone.x + rng() * zone.w,
      y: zone.y + rng() * zone.h,
      freq: rngRange(rng, 0.015, 0.06),
      phase: rng() * Math.PI * 2,
      amp: rngRange(rng, 0.8, 1.2),
    });
  }

  // Secondary layer: different frequency set for moire
  const layer2Sources: typeof sources = [];
  const layer2Count = rngInt(rng, 3, 5);
  for (let i = 0; i < layer2Count; i++) {
    layer2Sources.push({
      x: zone.x + rng() * zone.w,
      y: zone.y + rng() * zone.h,
      freq: rngRange(rng, 0.02, 0.08),
      phase: rng() * Math.PI * 2,
      amp: rngRange(rng, 0.5, 0.8),
    });
  }

  const grad1 = makeGradient([theme.ground, ...palette.colors.slice(0, 4)]);
  const grad2 = makeGradient([theme.ground, ...palette.colors.slice(Math.min(2, palette.colors.length - 1))]);

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      // Layer 1: sum of sine waves
      let sum1 = 0;
      for (const src of sources) {
        const dx = px - src.x;
        const dy = py - src.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        sum1 += Math.sin(dist * src.freq + src.phase) * src.amp;
      }
      sum1 = (sum1 / sourceCount) * 0.5 + 0.5; // normalize to 0-1

      // Layer 2
      let sum2 = 0;
      for (const src of layer2Sources) {
        const dx = px - src.x;
        const dy = py - src.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        sum2 += Math.sin(dist * src.freq + src.phase) * src.amp;
      }
      sum2 = (sum2 / layer2Count) * 0.5 + 0.5;

      // Combine layers
      const c1 = grad1(sum1);
      const c2 = grad2(sum2);

      // Screen blend
      const i = (py * width + px) * 4;
      if (theme.isLight) {
        data[i] = Math.round((c1[0] * c2[0]) / 255);
        data[i + 1] = Math.round((c1[1] * c2[1]) / 255);
        data[i + 2] = Math.round((c1[2] * c2[2]) / 255);
      } else {
        data[i] = Math.min(255, c1[0] + c2[0] - (c1[0] * c2[0]) / 255);
        data[i + 1] = Math.min(255, c1[1] + c2[1] - (c1[1] * c2[1]) / 255);
        data[i + 2] = Math.min(255, c1[2] + c2[2] - (c1[2] * c2[2]) / 255);
      }
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  // Draw faint circles at source positions
  ctx.save();
  ctx.lineWidth = 0.5;
  for (const src of sources) {
    ctx.strokeStyle = palette.colors[Math.floor(rng() * palette.colors.length)];
    ctx.globalAlpha = 0.06;
    for (let r = 20; r < 300; r += Math.PI / src.freq) {
      ctx.beginPath();
      ctx.arc(src.x, src.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Glyphs at wave nodes (where interference cancels)
  const glyphCount = rngInt(rng, 5, 10);
  for (let i = 0; i < glyphCount; i++) {
    const gx = zone.x + rng() * zone.w;
    const gy = zone.y + rng() * zone.h;
    drawGlyph(ctx, gx, gy, rngRange(rng, 25, 60), Math.floor(rng() * 24), rng() * Math.PI * 2, {
      color: palette.colors[Math.floor(rng() * palette.colors.length)],
      opacity: rngRange(rng, 0.08, 0.2),
      strokeWidth: 1,
    });
  }
}
