import type { RenderContext } from '../render';
import { domainWarp } from '../lib/noise';
import { hexToRgb, makeGradient } from '../lib/palettes';
import { sdfCircle, sdfBox, sdfSmoothUnion } from '../lib/geometry';
import { drawWarpedGlyph } from '../lib/glyph';
import { rngRange } from '../lib/prng';

export function renderWarp(rc: RenderContext) {
  const { ctx, width, height, rng, noise, palette, theme, zone } = rc;

  // Seed-derived parameters
  const freq1 = rngRange(rng, 0.003, 0.008);
  const freq2 = rngRange(rng, 0.004, 0.01);
  const freq3 = rngRange(rng, 0.002, 0.006);
  const amp1 = rngRange(rng, 80, 200);
  const amp2 = rngRange(rng, 60, 160);
  const ox1 = rng() * 1000;
  const oy1 = rng() * 1000;
  const ox2 = rng() * 1000;
  const oy2 = rng() * 1000;

  // SDF shapes (2-4)
  const numShapes = 2 + Math.floor(rng() * 3);
  const shapes: { type: 'circle' | 'box'; cx: number; cy: number; r: number; hw?: number; hh?: number }[] = [];
  for (let i = 0; i < numShapes; i++) {
    if (rng() > 0.5) {
      shapes.push({
        type: 'circle',
        cx: zone.x + rng() * zone.w,
        cy: zone.y + rng() * zone.h,
        r: rngRange(rng, 60, 200),
      });
    } else {
      shapes.push({
        type: 'box',
        cx: zone.x + rng() * zone.w,
        cy: zone.y + rng() * zone.h,
        r: 0,
        hw: rngRange(rng, 80, 250),
        hh: rngRange(rng, 50, 150),
      });
    }
  }

  // Two gradients — switched by SDF
  const grad1 = makeGradient([theme.ground, palette.colors[0], palette.colors[1], palette.colors[2], palette.colors[0]]);
  const grad2 = makeGradient([theme.ground, palette.colors[3], palette.colors[4], palette.colors[1], palette.colors[3]]);

  // Per-pixel rendering
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const v = domainWarp(noise, px, py, freq1, freq2, freq3, amp1, amp2, ox1, oy1, ox2, oy2);

      // Compute combined SDF
      let sdf = Infinity;
      for (const s of shapes) {
        let d: number;
        if (s.type === 'circle') {
          d = sdfCircle(px, py, s.cx, s.cy, s.r);
        } else {
          d = sdfBox(px, py, s.cx, s.cy, s.hw!, s.hh!, 15);
        }
        sdf = sdf === Infinity ? d : sdfSmoothUnion(sdf, d, 80);
      }

      // SDF modulates gradient selection
      const sdfNorm = 1 / (1 + Math.exp(-sdf * 0.02)); // sigmoid 0-1
      const c1 = grad1(v);
      const c2 = grad2(v);

      const r = Math.round(c1[0] * (1 - sdfNorm) + c2[0] * sdfNorm);
      const g = Math.round(c1[1] * (1 - sdfNorm) + c2[1] * sdfNorm);
      const b = Math.round(c1[2] * (1 - sdfNorm) + c2[2] * sdfNorm);

      const i = (py * width + px) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  // Contour lines at thresholds
  const thresholds = [0.25, 0.5, 0.75];
  const contourColor = theme.isLight ? `rgba(30,30,30,0.08)` : `rgba(255,255,255,0.08)`;
  ctx.strokeStyle = contourColor;
  ctx.lineWidth = 0.8;

  for (const thresh of thresholds) {
    ctx.beginPath();
    for (let py = 1; py < height - 1; py += 2) {
      for (let px = 1; px < width - 1; px += 2) {
        const v = domainWarp(noise, px, py, freq1, freq2, freq3, amp1, amp2, ox1, oy1, ox2, oy2);
        const vr = domainWarp(noise, px + 1, py, freq1, freq2, freq3, amp1, amp2, ox1, oy1, ox2, oy2);
        const vb = domainWarp(noise, px, py + 1, freq1, freq2, freq3, amp1, amp2, ox1, oy1, ox2, oy2);

        if ((v - thresh) * (vr - thresh) < 0 || (v - thresh) * (vb - thresh) < 0) {
          ctx.moveTo(px, py);
          ctx.lineTo(px + 1, py + 1);
        }
      }
    }
    ctx.stroke();
  }

  // Warped Ge'ez glyphs
  const glyphCount = 5 + Math.floor(rng() * 4);
  const warpFn = (wx: number, wy: number): [number, number] => {
    const wv = domainWarp(noise, wx * 0.8, wy * 0.8, freq1, freq2, freq3, amp1 * 0.3, amp2 * 0.3, ox1, oy1, ox2, oy2);
    return [wx + (wv - 0.5) * 40, wy + (wv - 0.5) * 40];
  };

  for (let i = 0; i < glyphCount; i++) {
    const gx = zone.x + rng() * zone.w;
    const gy = zone.y + rng() * zone.h;
    const gSize = rngRange(rng, 40, 100);
    const gIdx = Math.floor(rng() * 24);
    const gRot = rng() * Math.PI * 2;
    const gOpacity = rngRange(rng, 0.12, 0.35);
    const gColor = palette.colors[Math.floor(rng() * palette.colors.length)];

    drawWarpedGlyph(ctx, gx, gy, gSize, gIdx, gRot, warpFn, {
      color: gColor,
      opacity: gOpacity,
      strokeWidth: 1.5,
    });
  }
}
