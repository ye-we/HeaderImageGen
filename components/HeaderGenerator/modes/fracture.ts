import type { RenderContext } from '../render';
import { rngRange, rngInt } from '../lib/prng';
import { hexToRgb, rgbToHex } from '../lib/palettes';
import { drawGlyph } from '../lib/glyph';

interface CrackSegment {
  x1: number; y1: number;
  x2: number; y2: number;
  depth: number;
  colorIdx: number;
}

export function renderFracture(rc: RenderContext) {
  const { ctx, width, height, rng, noise, palette, theme, zone } = rc;

  const seedPoints = rngInt(rng, 3, 7);
  const segments: CrackSegment[] = [];

  // Generate crack networks from seed points
  for (let s = 0; s < seedPoints; s++) {
    const sx = zone.x + rng() * zone.w;
    const sy = zone.y + rng() * zone.h;
    const branches = rngInt(rng, 3, 8);

    for (let b = 0; b < branches; b++) {
      let cx = sx;
      let cy = sy;
      let angle = rng() * Math.PI * 2;
      const colorIdx = Math.floor(rng() * palette.colors.length);
      const stepLen = rngRange(rng, 4, 12);
      const steps = rngInt(rng, 20, 80);
      const curvature = rngRange(rng, 0.1, 0.5);

      for (let step = 0; step < steps; step++) {
        // Stress field from noise affects direction
        const stressAngle = noise(cx * 0.005, cy * 0.005) * Math.PI * 2;
        angle += (stressAngle - angle) * curvature + (rng() - 0.5) * 0.6;

        const nx = cx + Math.cos(angle) * stepLen;
        const ny = cy + Math.sin(angle) * stepLen;

        if (nx < zone.x - 20 || nx > zone.x + zone.w + 20 ||
            ny < zone.y - 20 || ny > zone.y + zone.h + 20) break;

        segments.push({
          x1: cx, y1: cy, x2: nx, y2: ny,
          depth: step / steps,
          colorIdx,
        });

        cx = nx;
        cy = ny;

        // Random branching
        if (rng() < 0.08 && step > 5) {
          let bAngle = angle + (rng() > 0.5 ? 1 : -1) * rngRange(rng, 0.4, 1.2);
          let bx = cx, by = cy;
          const bSteps = rngInt(rng, 5, 25);
          const bColorIdx = Math.floor(rng() * palette.colors.length);

          for (let bs = 0; bs < bSteps; bs++) {
            bAngle += (rng() - 0.5) * 0.4;
            const bnx = bx + Math.cos(bAngle) * stepLen * 0.7;
            const bny = by + Math.sin(bAngle) * stepLen * 0.7;

            segments.push({
              x1: bx, y1: by, x2: bnx, y2: bny,
              depth: (step + bs) / (steps + bSteps),
              colorIdx: bColorIdx,
            });

            bx = bnx;
            by = bny;
          }
        }
      }
    }
  }

  // Draw background texture — very subtle noise fill
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const groundRgb = hexToRgb(theme.ground);
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const nv = noise(px * 0.01, py * 0.01);
      const variation = (nv - 0.5) * 8;
      const i = (py * width + px) * 4;
      data[i] = Math.max(0, Math.min(255, groundRgb[0] + variation));
      data[i + 1] = Math.max(0, Math.min(255, groundRgb[1] + variation));
      data[i + 2] = Math.max(0, Math.min(255, groundRgb[2] + variation));
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(imageData, 0, 0);

  // Draw crack segments
  ctx.save();
  ctx.lineCap = 'round';

  // Glow pass
  for (const seg of segments) {
    const color = palette.colors[seg.colorIdx];
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.04;
    ctx.lineWidth = 6 * (1 - seg.depth * 0.5);
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
  }

  // Main line pass
  for (const seg of segments) {
    const color = palette.colors[seg.colorIdx];
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.3 + (1 - seg.depth) * 0.5;
    ctx.lineWidth = 0.5 + (1 - seg.depth) * 1.5;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
  }

  // Bright core pass (thinnest)
  for (const seg of segments) {
    if (seg.depth > 0.6) continue;
    const color = palette.colors[seg.colorIdx];
    const rgb = hexToRgb(color);
    const bright = rgbToHex(
      Math.min(255, rgb[0] + 80),
      Math.min(255, rgb[1] + 80),
      Math.min(255, rgb[2] + 80)
    );
    ctx.strokeStyle = bright;
    ctx.globalAlpha = 0.15;
    ctx.lineWidth = 0.3;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
  }

  ctx.restore();

  // Fill some enclosed regions with faint color
  const fillCount = rngInt(rng, 5, 12);
  ctx.save();
  for (let i = 0; i < fillCount; i++) {
    const fx = zone.x + rng() * zone.w;
    const fy = zone.y + rng() * zone.h;
    const fr = rngRange(rng, 20, 60);
    const color = palette.colors[Math.floor(rng() * palette.colors.length)];

    const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = grad;
    ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
  }
  ctx.restore();

  // Glyphs at crack intersections
  const glyphCount = rngInt(rng, 4, 8);
  for (let i = 0; i < glyphCount; i++) {
    if (segments.length === 0) break;
    const seg = segments[Math.floor(rng() * segments.length)];
    drawGlyph(ctx, seg.x1, seg.y1, rngRange(rng, 25, 55), Math.floor(rng() * 24), rng() * Math.PI * 2, {
      color: palette.colors[Math.floor(rng() * palette.colors.length)],
      opacity: rngRange(rng, 0.08, 0.2),
      strokeWidth: 1,
    });
  }
}
