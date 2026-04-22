import type { RenderContext } from '../render';
import { rngRange, rngInt } from '../lib/prng';
import { hexToRgb, rgbToHex } from '../lib/palettes';
import { drawGlyph } from '../lib/glyph';

type WeavePattern = number[][]; // 1 = warp over weft, 0 = weft over warp

const PATTERNS: { name: string; grid: WeavePattern }[] = [
  { name: 'plain', grid: [[1,0],[0,1]] },
  { name: 'twill', grid: [[1,1,0,0],[0,1,1,0],[0,0,1,1],[1,0,0,1]] },
  { name: 'satin', grid: [[1,0,0,0,0],[0,0,1,0,0],[0,0,0,0,1],[0,1,0,0,0],[0,0,0,1,0]] },
  { name: 'basket', grid: [[1,1,0,0],[1,1,0,0],[0,0,1,1],[0,0,1,1]] },
  { name: 'herringbone', grid: [[1,1,0,0,0,0],[0,1,1,0,0,0],[0,0,1,1,0,0],[0,0,0,1,1,0],[0,0,0,0,1,1],[0,0,0,0,0,1]] },
];

export function renderWeave(rc: RenderContext) {
  const { ctx, width, height, rng, noise, palette, theme, zone } = rc;

  const pattern = PATTERNS[rngInt(rng, 0, PATTERNS.length)];
  const pgrid = pattern.grid;
  const pw = pgrid[0].length;
  const ph = pgrid.length;

  const threadWidth = rngRange(rng, 6, 14);
  const gap = rngRange(rng, 0.5, 2);
  const cellSize = threadWidth + gap;
  const angle = rngRange(rng, -0.15, 0.15); // slight rotation

  // Colors for warp and weft
  const warpColors = palette.colors.slice(0, Math.ceil(palette.colors.length / 2));
  const weftColors = palette.colors.slice(Math.floor(palette.colors.length / 2));

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(angle);
  ctx.translate(-width / 2, -height / 2);

  const cols = Math.ceil(width / cellSize) + 4;
  const rows = Math.ceil(height / cellSize) + 4;
  const startX = -cellSize * 2;
  const startY = -cellSize * 2;

  // Draw weft threads first (horizontal), then warp (vertical) on top where pattern says
  // Pass 1: weft (horizontal)
  for (let row = 0; row < rows; row++) {
    const y = startY + row * cellSize;
    const baseColor = weftColors[row % weftColors.length];
    const rgb = hexToRgb(baseColor);

    for (let col = 0; col < cols; col++) {
      const x = startX + col * cellSize;
      const patRow = row % ph;
      const patCol = col % pw;

      // Weft is visible where pattern is 0
      if (pgrid[patRow][patCol] === 0) {
        // Slight color variation from noise
        const nv = noise(col * 0.3, row * 0.3);
        const variation = (nv - 0.5) * 25;
        ctx.fillStyle = rgbToHex(
          Math.max(0, Math.min(255, rgb[0] + variation)),
          Math.max(0, Math.min(255, rgb[1] + variation)),
          Math.max(0, Math.min(255, rgb[2] + variation))
        );
        ctx.fillRect(x, y + gap / 2, cellSize, threadWidth);
      }
    }
  }

  // Pass 2: warp (vertical)
  for (let col = 0; col < cols; col++) {
    const x = startX + col * cellSize;
    const baseColor = warpColors[col % warpColors.length];
    const rgb = hexToRgb(baseColor);

    for (let row = 0; row < rows; row++) {
      const y = startY + row * cellSize;
      const patRow = row % ph;
      const patCol = col % pw;

      // Warp is visible where pattern is 1
      if (pgrid[patRow][patCol] === 1) {
        const nv = noise(col * 0.3 + 100, row * 0.3 + 100);
        const variation = (nv - 0.5) * 25;
        ctx.fillStyle = rgbToHex(
          Math.max(0, Math.min(255, rgb[0] + variation)),
          Math.max(0, Math.min(255, rgb[1] + variation)),
          Math.max(0, Math.min(255, rgb[2] + variation))
        );
        ctx.fillRect(x + gap / 2, y, threadWidth, cellSize);

        // Shadow at crossing
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(x + gap / 2, y + cellSize - 2, threadWidth, 2);
      }
    }
  }

  ctx.restore();

  // Subtle diagonal accent threads
  const accentCount = rngInt(rng, 3, 7);
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.lineWidth = 1;
  for (let i = 0; i < accentCount; i++) {
    ctx.strokeStyle = palette.colors[Math.floor(rng() * palette.colors.length)];
    const sx = rng() * width;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + height * rngRange(rng, -0.3, 0.3), height);
    ctx.stroke();
  }
  ctx.restore();

  // Glyphs woven into the fabric
  const glyphCount = rngInt(rng, 4, 8);
  for (let i = 0; i < glyphCount; i++) {
    const gx = zone.x + rng() * zone.w;
    const gy = zone.y + rng() * zone.h;
    drawGlyph(ctx, gx, gy, rngRange(rng, 30, 70), Math.floor(rng() * 24), angle + rng() * 0.3, {
      color: palette.colors[Math.floor(rng() * palette.colors.length)],
      opacity: rngRange(rng, 0.1, 0.25),
      strokeWidth: 1.2,
    });
  }
}
