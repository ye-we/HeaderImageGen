import type { RenderContext } from '../render';
import { rngRange, rngInt, rngPick } from '../lib/prng';
import { hexToRgb, rgbToHex } from '../lib/palettes';
import { drawGlyph } from '../lib/glyph';

interface Tile {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  color: string;
  metallic: number; // 0-1, brightness variation for metallic feel
}

export function renderMosaic(rc: RenderContext) {
  const { ctx, width, height, rng, palette, theme, zone } = rc;

  // Macro shape selection
  const shapeType = rngPick(rng, ['circle', 'diagonal', 'figure8'] as const);
  const centerX = zone.x + zone.w * 0.5;
  const centerY = zone.y + zone.h * 0.5;

  // Distance function for the macro shape
  const shapeDist = (x: number, y: number): number => {
    const nx = (x - centerX) / (zone.w * 0.5);
    const ny = (y - centerY) / (zone.h * 0.5);

    switch (shapeType) {
      case 'circle':
        return Math.sqrt(nx * nx + ny * ny);
      case 'diagonal': {
        // Diagonal wave
        const wave = Math.sin((nx + ny) * Math.PI * 1.5) * 0.3;
        return Math.abs(nx - ny + wave);
      }
      case 'figure8': {
        // Lemniscate-like
        const theta = Math.atan2(ny, nx);
        const r2 = nx * nx + ny * ny;
        const lem = Math.cos(2 * theta);
        return Math.abs(r2 - Math.max(0, lem) * 0.8);
      }
    }
  };

  // Generate tiles
  const tileCount = rngInt(rng, 300, 500);
  const tiles: Tile[] = [];

  for (let i = 0; i < tileCount; i++) {
    // Bias placement toward the macro shape
    let tx: number, ty: number;
    let attempts = 0;
    do {
      tx = zone.x + rng() * zone.w;
      ty = zone.y + rng() * zone.h;
      attempts++;
    } while (shapeDist(tx, ty) > 0.6 && rng() > 0.15 && attempts < 20);

    const dist = shapeDist(tx, ty);
    const density = Math.max(0, 1 - dist * 1.5);

    // Closer to shape = bigger tiles
    const baseSize = rngRange(rng, 6, 20);
    const sizeMultiplier = 0.5 + density * 1.0;
    const tw = baseSize * sizeMultiplier * rngRange(rng, 0.7, 1.5);
    const th = baseSize * sizeMultiplier * rngRange(rng, 0.5, 1.2);

    // Color with metallic variation
    const baseColor = rngPick(rng, palette.colors);
    const baseRgb = hexToRgb(baseColor);
    const metallic = rngRange(rng, -30, 40);
    const tileColor = rgbToHex(
      Math.max(0, Math.min(255, baseRgb[0] + metallic)),
      Math.max(0, Math.min(255, baseRgb[1] + metallic * 0.8)),
      Math.max(0, Math.min(255, baseRgb[2] + metallic * 0.5))
    );

    tiles.push({
      x: tx,
      y: ty,
      w: tw,
      h: th,
      rotation: rngRange(rng, -0.3, 0.3),
      color: tileColor,
      metallic: rngRange(rng, 0, 1),
    });
  }

  // Sort tiles by distance from shape (far first, close last — close tiles render on top)
  tiles.sort((a, b) => shapeDist(b.x, b.y) - shapeDist(a.x, a.y));

  // Draw tiles
  for (const tile of tiles) {
    const dist = shapeDist(tile.x, tile.y);
    const opacity = Math.max(0.1, Math.min(0.9, 1 - dist * 0.8));

    ctx.save();
    ctx.translate(tile.x, tile.y);
    ctx.rotate(tile.rotation);
    ctx.globalAlpha = opacity;

    // Tile body with slight bevel effect
    ctx.fillStyle = tile.color;
    ctx.fillRect(-tile.w / 2, -tile.h / 2, tile.w, tile.h);

    // Highlight edge (metallic sheen)
    if (tile.metallic > 0.4) {
      ctx.globalAlpha = opacity * 0.3;
      ctx.fillStyle = theme.isLight ? 'rgba(60,50,30,0.2)' : 'rgba(255,240,200,0.15)';
      ctx.fillRect(-tile.w / 2, -tile.h / 2, tile.w, tile.h * 0.25);
    }

    // Shadow edge
    ctx.globalAlpha = opacity * 0.15;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(-tile.w / 2, tile.h / 2 - tile.h * 0.15, tile.w, tile.h * 0.15);

    ctx.restore();
  }

  // Wire connections between nearby tiles
  ctx.save();
  ctx.strokeStyle = theme.isLight ? 'rgba(80,60,30,0.08)' : 'rgba(180,160,120,0.06)';
  ctx.lineWidth = 0.5;

  for (let i = 0; i < tiles.length; i++) {
    const ti = tiles[i];
    // Connect to 1-2 nearest neighbors
    let connections = 0;
    for (let j = i + 1; j < tiles.length && connections < 2; j++) {
      const tj = tiles[j];
      const dx = ti.x - tj.x;
      const dy = ti.y - tj.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 40) {
        ctx.beginPath();
        ctx.moveTo(ti.x, ti.y);
        ctx.lineTo(tj.x, tj.y);
        ctx.stroke();
        connections++;
      }
    }
  }
  ctx.restore();

  // Glyphs etched into large tiles
  const largeTiles = tiles
    .filter(t => t.w * t.h > 200)
    .sort((a, b) => b.w * b.h - a.w * a.h)
    .slice(0, 8);

  for (const tile of largeTiles) {
    if (rng() > 0.5) continue;
    const gSize = Math.min(tile.w, tile.h) * 0.7;
    drawGlyph(ctx, tile.x, tile.y, gSize, Math.floor(rng() * 24), tile.rotation, {
      color: theme.isLight ? '#2a2010' : '#e0d0a0',
      opacity: 0.2,
      strokeWidth: 0.8,
    });
  }
}
