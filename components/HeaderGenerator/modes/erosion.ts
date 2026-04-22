import type { RenderContext } from '../render';
import { rngRange, rngInt } from '../lib/prng';
import { makeOctaveNoise } from '../lib/noise';
import { makeGradient } from '../lib/palettes';
import { drawGlyph } from '../lib/glyph';

export function renderErosion(rc: RenderContext) {
  const { ctx, width, height, rng, noise, palette, theme, zone } = rc;

  const octNoise = makeOctaveNoise(noise, 6, 2.0, 0.5);
  const freq = rngRange(rng, 0.002, 0.005);
  const offsetX = rng() * 1000;
  const offsetY = rng() * 1000;

  // Generate heightfield on a coarse grid
  const gw = Math.ceil(width / 4);
  const gh = Math.ceil(height / 4);
  const hmap = new Float32Array(gw * gh);

  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      hmap[y * gw + x] = octNoise(x * freq * 4 + offsetX, y * freq * 4 + offsetY);
    }
  }

  // Simulate hydraulic erosion
  const droplets = rngInt(rng, 3000, 6000);
  const erosionRate = 0.03;
  const depositionRate = 0.02;
  const evapRate = 0.01;

  for (let d = 0; d < droplets; d++) {
    let dx = rng() * (gw - 2) + 1;
    let dy = rng() * (gh - 2) + 1;
    let sediment = 0;
    let water = 1;
    let speed = 0;

    for (let step = 0; step < 60; step++) {
      const ix = Math.floor(dx);
      const iy = Math.floor(dy);
      if (ix < 1 || ix >= gw - 1 || iy < 1 || iy >= gh - 1) break;

      const idx = iy * gw + ix;
      const h = hmap[idx];

      // Gradient via neighbors
      const gx = (hmap[idx + 1] - hmap[idx - 1]) * 0.5;
      const gy = (hmap[idx + gw] - hmap[idx - gw]) * 0.5;
      const glen = Math.sqrt(gx * gx + gy * gy) || 0.001;

      dx -= gx / glen * 1.2;
      dy -= gy / glen * 1.2;

      const nix = Math.floor(dx);
      const niy = Math.floor(dy);
      if (nix < 0 || nix >= gw || niy < 0 || niy >= gh) break;

      const newH = hmap[niy * gw + nix];
      const diff = h - newH;

      if (diff > 0) {
        // Erode
        const erode = Math.min(diff * 0.5, erosionRate * speed);
        hmap[idx] -= erode;
        sediment += erode;
      } else {
        // Deposit
        const deposit = Math.min(sediment, -diff * depositionRate);
        hmap[niy * gw + nix] += deposit;
        sediment -= deposit;
      }

      speed = Math.sqrt(speed * speed + Math.abs(diff));
      water *= (1 - evapRate);
      if (water < 0.01) break;
    }
  }

  // Render as contour map with palette gradient
  const grad = makeGradient([theme.ground, ...palette.colors.slice(0, 5)]);

  // Find height range
  let minH = Infinity, maxH = -Infinity;
  for (let i = 0; i < hmap.length; i++) {
    if (hmap[i] < minH) minH = hmap[i];
    if (hmap[i] > maxH) maxH = hmap[i];
  }
  const rangeH = maxH - minH || 1;

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      // Bilinear sample from heightmap
      const gx = (px / width) * gw;
      const gy = (py / height) * gh;
      const gxi = Math.max(0, Math.min(gw - 2, Math.floor(gx)));
      const gyi = Math.max(0, Math.min(gh - 2, Math.floor(gy)));
      const fx = gx - gxi;
      const fy = gy - gyi;

      const h = hmap[gyi * gw + gxi] * (1 - fx) * (1 - fy) +
                hmap[gyi * gw + gxi + 1] * fx * (1 - fy) +
                hmap[(gyi + 1) * gw + gxi] * (1 - fx) * fy +
                hmap[(gyi + 1) * gw + gxi + 1] * fx * fy;

      const t = (h - minH) / rangeH;
      const color = grad(t);
      const i = (py * width + px) * 4;
      data[i] = color[0];
      data[i + 1] = color[1];
      data[i + 2] = color[2];
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  // Contour lines
  const contourLevels = rngInt(rng, 12, 20);
  ctx.save();
  ctx.strokeStyle = theme.isLight ? 'rgba(30,30,30,0.15)' : 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 0.6;

  for (let level = 0; level < contourLevels; level++) {
    const threshold = minH + (level / contourLevels) * rangeH;
    ctx.beginPath();
    for (let gy = 1; gy < gh - 1; gy++) {
      for (let gx = 1; gx < gw - 1; gx++) {
        const v = hmap[gy * gw + gx];
        const vr = hmap[gy * gw + gx + 1];
        const vb = hmap[(gy + 1) * gw + gx];
        if ((v - threshold) * (vr - threshold) < 0 || (v - threshold) * (vb - threshold) < 0) {
          const px = (gx / gw) * width;
          const py = (gy / gh) * height;
          ctx.moveTo(px, py);
          ctx.lineTo(px + 3, py + 3);
        }
      }
    }
    ctx.stroke();
  }
  ctx.restore();

  // Glyphs at peaks
  const glyphCount = rngInt(rng, 4, 8);
  for (let i = 0; i < glyphCount; i++) {
    const gx = zone.x + rng() * zone.w;
    const gy = zone.y + rng() * zone.h;
    drawGlyph(ctx, gx, gy, rngRange(rng, 30, 70), Math.floor(rng() * 24), rng() * Math.PI * 2, {
      color: palette.colors[Math.floor(rng() * palette.colors.length)],
      opacity: rngRange(rng, 0.08, 0.18),
      strokeWidth: 1,
    });
  }
}
