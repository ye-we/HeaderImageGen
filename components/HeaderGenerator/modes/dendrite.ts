import type { RenderContext } from '../render';
import { rngRange, rngInt } from '../lib/prng';
import { drawGlyph } from '../lib/glyph';

export function renderDendrite(rc: RenderContext) {
  const { ctx, width, height, rng, palette, theme, zone } = rc;

  // Diffusion-limited aggregation on a grid
  const scale = 3;
  const gw = Math.ceil(zone.w / scale);
  const gh = Math.ceil(zone.h / scale);
  const grid = new Uint8Array(gw * gh); // 0=empty, 1=frozen

  // Seed points
  const seedCount = rngInt(rng, 2, 5);
  const seeds: [number, number][] = [];
  for (let i = 0; i < seedCount; i++) {
    const sx = rngInt(rng, gw * 0.2, gw * 0.8);
    const sy = rngInt(rng, gh * 0.2, gh * 0.8);
    grid[sy * gw + sx] = 1;
    seeds.push([sx, sy]);
  }

  // Track frozen points with their "age" for coloring
  const ages = new Float32Array(gw * gh);
  let frozenCount = seedCount;

  const maxParticles = rngInt(rng, 8000, 15000);
  const targetFrozen = rngInt(rng, 3000, 6000);

  for (let p = 0; p < maxParticles && frozenCount < targetFrozen; p++) {
    // Spawn on boundary
    let px: number, py: number;
    const side = Math.floor(rng() * 4);
    switch (side) {
      case 0: px = Math.floor(rng() * gw); py = 0; break;
      case 1: px = Math.floor(rng() * gw); py = gh - 1; break;
      case 2: px = 0; py = Math.floor(rng() * gh); break;
      default: px = gw - 1; py = Math.floor(rng() * gh); break;
    }

    // Random walk
    for (let step = 0; step < 2000; step++) {
      const dir = Math.floor(rng() * 4);
      const nx = px + (dir === 0 ? 1 : dir === 1 ? -1 : 0);
      const ny = py + (dir === 2 ? 1 : dir === 3 ? -1 : 0);

      if (nx < 0 || nx >= gw || ny < 0 || ny >= gh) break;

      // Check if neighbor is frozen
      let hasNeighbor = false;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const cx = nx + dx, cy = ny + dy;
          if (cx >= 0 && cx < gw && cy >= 0 && cy < gh && grid[cy * gw + cx] === 1) {
            hasNeighbor = true;
          }
        }
      }

      if (hasNeighbor && grid[ny * gw + nx] === 0) {
        // Freeze
        grid[ny * gw + nx] = 1;
        ages[ny * gw + nx] = frozenCount / targetFrozen;
        frozenCount++;
        break;
      }

      px = nx;
      py = ny;
    }
  }

  // Render
  const colors = palette.colors;
  const bgRgb = theme.isLight ? [30, 30, 30] : [255, 255, 255];

  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      if (grid[gy * gw + gx] === 0) continue;

      const age = ages[gy * gw + gx];
      const color = colors[Math.floor(age * (colors.length - 1)) % colors.length];
      const px = zone.x + gx * scale;
      const py = zone.y + gy * scale;

      ctx.fillStyle = color;
      ctx.globalAlpha = 0.5 + age * 0.5;
      ctx.fillRect(px, py, scale, scale);
    }
  }
  ctx.globalAlpha = 1;

  // Glow around seed points
  for (const [sx, sy] of seeds) {
    const px = zone.x + sx * scale;
    const py = zone.y + sy * scale;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, 40);
    const glowColor = colors[Math.floor(rng() * colors.length)];
    grad.addColorStop(0, glowColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = grad;
    ctx.fillRect(px - 40, py - 40, 80, 80);
    ctx.restore();
  }

  // Glyphs at branch tips
  const glyphCount = rngInt(rng, 5, 10);
  for (let i = 0; i < glyphCount; i++) {
    // Find a random frozen point near the edge
    const attempts = 50;
    for (let a = 0; a < attempts; a++) {
      const gx = Math.floor(rng() * gw);
      const gy = Math.floor(rng() * gh);
      if (grid[gy * gw + gx] === 1 && ages[gy * gw + gx] > 0.7) {
        const px = zone.x + gx * scale;
        const py = zone.y + gy * scale;
        drawGlyph(ctx, px, py, rngRange(rng, 20, 50), Math.floor(rng() * 24), rng() * Math.PI * 2, {
          color: colors[Math.floor(rng() * colors.length)],
          opacity: rngRange(rng, 0.1, 0.25),
          strokeWidth: 1,
        });
        break;
      }
    }
  }
}
