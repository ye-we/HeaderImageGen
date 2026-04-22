import type { RenderContext } from '../render';
import { rngRange, rngInt } from '../lib/prng';
import { hexToRgb, lerpColor, rgbToHex } from '../lib/palettes';
import { poissonDisk, computeVoronoiCells, polygonArea, polygonCentroid } from '../lib/geometry';
import { drawGlyph } from '../lib/glyph';

export function renderTessellation(rc: RenderContext) {
  const { ctx, width, height, rng, noise, palette, theme, zone } = rc;

  // Generate seed points within zone via Poisson disk
  const pointCount = rngInt(rng, 60, 120);
  const minDist = Math.sqrt((zone.w * zone.h) / pointCount) * 0.8;
  const rawPoints = poissonDisk(zone.w, zone.h, minDist, rng);
  const points: [number, number][] = rawPoints.map(([x, y]) => [x + zone.x, y + zone.y]);

  // Compute Voronoi cells
  const cells = computeVoronoiCells(points, width, height);

  // Draw cells
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    if (cell.polygon.length < 3) continue;

    // Cell color from palette with noise variation
    const colorIdx = i % palette.colors.length;
    const baseRgb = hexToRgb(palette.colors[colorIdx]);
    const noiseVal = noise(cell.site[0] * 0.01, cell.site[1] * 0.01);
    const variation = (noiseVal - 0.5) * 40;
    const cellColor = rgbToHex(
      Math.max(0, Math.min(255, baseRgb[0] + variation)),
      Math.max(0, Math.min(255, baseRgb[1] + variation)),
      Math.max(0, Math.min(255, baseRgb[2] + variation))
    );

    // Fill cell
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = cellColor;
    ctx.beginPath();
    ctx.moveTo(cell.polygon[0][0], cell.polygon[0][1]);
    for (let j = 1; j < cell.polygon.length; j++) {
      ctx.lineTo(cell.polygon[j][0], cell.polygon[j][1]);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Penrose-style subdivision in 30-50% of cells
    if (rng() < 0.4) {
      drawSubdivision(ctx, cell.polygon, palette.colors[(colorIdx + 2) % palette.colors.length], rng);
    }

    // Interior concentric outlines in 10-20% of cells
    if (rng() < 0.15 && cell.polygon.length >= 3) {
      drawConcentricOutlines(ctx, cell.polygon, cell.site, palette.colors[(colorIdx + 1) % palette.colors.length]);
    }
  }

  // Cell edges
  ctx.save();
  ctx.strokeStyle = theme.isLight ? 'rgba(30,20,10,0.25)' : 'rgba(200,180,140,0.2)';
  ctx.lineWidth = 1;
  for (const cell of cells) {
    if (cell.polygon.length < 3) continue;
    ctx.beginPath();
    ctx.moveTo(cell.polygon[0][0], cell.polygon[0][1]);
    for (let j = 1; j < cell.polygon.length; j++) {
      ctx.lineTo(cell.polygon[j][0], cell.polygon[j][1]);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();

  // Accent lines connecting some centroids
  const accentCount = rngInt(rng, 3, 8);
  ctx.save();
  ctx.strokeStyle = palette.colors[0];
  ctx.globalAlpha = 0.06;
  ctx.lineWidth = 0.8;
  for (let i = 0; i < accentCount; i++) {
    const a = rngInt(rng, 0, cells.length);
    const b = rngInt(rng, 0, cells.length);
    if (a === b) continue;
    ctx.beginPath();
    ctx.moveTo(cells[a].site[0], cells[a].site[1]);
    ctx.lineTo(cells[b].site[0], cells[b].site[1]);
    ctx.stroke();
  }
  ctx.restore();

  // Ge'ez glyphs in selected large cells
  const sortedCells = cells
    .filter(c => c.polygon.length >= 3)
    .map(c => ({ ...c, area: Math.abs(polygonArea(c.polygon)) }))
    .sort((a, b) => b.area - a.area);

  const glyphCount = rngInt(rng, 6, 12);
  for (let i = 0; i < Math.min(glyphCount, sortedCells.length); i++) {
    const cell = sortedCells[i];
    const centroid = polygonCentroid(cell.polygon);
    const maxSize = Math.sqrt(cell.area) * 0.5;
    const gSize = Math.min(maxSize, rngRange(rng, 25, 60));
    const gColor = palette.colors[rngInt(rng, 0, palette.colors.length)];

    drawGlyph(ctx, centroid[0], centroid[1], gSize, Math.floor(rng() * 24), rng() * Math.PI * 2, {
      color: gColor,
      opacity: rngRange(rng, 0.15, 0.35),
      strokeWidth: 1.2,
    });
  }
}

function drawSubdivision(
  ctx: CanvasRenderingContext2D,
  polygon: [number, number][],
  color: string,
  rng: () => number
) {
  if (polygon.length < 3) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.2;
  ctx.lineWidth = 0.6;

  // Draw rhombus-like subdivisions by connecting edge midpoints
  const midpoints: [number, number][] = [];
  for (let i = 0; i < polygon.length; i++) {
    const j = (i + 1) % polygon.length;
    midpoints.push([
      (polygon[i][0] + polygon[j][0]) / 2,
      (polygon[i][1] + polygon[j][1]) / 2,
    ]);
  }

  // Connect alternate midpoints to create diamond shapes
  ctx.beginPath();
  for (let i = 0; i < midpoints.length; i++) {
    const j = (i + 2) % midpoints.length;
    ctx.moveTo(midpoints[i][0], midpoints[i][1]);
    ctx.lineTo(midpoints[j][0], midpoints[j][1]);
  }
  ctx.stroke();

  // Second level: connect midpoints of midpoints
  if (rng() < 0.5 && midpoints.length >= 4) {
    const mid2: [number, number][] = [];
    for (let i = 0; i < midpoints.length; i++) {
      const j = (i + 1) % midpoints.length;
      mid2.push([
        (midpoints[i][0] + midpoints[j][0]) / 2,
        (midpoints[i][1] + midpoints[j][1]) / 2,
      ]);
    }
    ctx.globalAlpha = 0.12;
    ctx.beginPath();
    ctx.moveTo(mid2[0][0], mid2[0][1]);
    for (let i = 1; i < mid2.length; i++) {
      ctx.lineTo(mid2[i][0], mid2[i][1]);
    }
    ctx.closePath();
    ctx.stroke();
  }

  ctx.restore();
}

function drawConcentricOutlines(
  ctx: CanvasRenderingContext2D,
  polygon: [number, number][],
  center: [number, number],
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.5;

  for (let level = 1; level <= 3; level++) {
    const t = level / 4;
    ctx.globalAlpha = 0.1 * (4 - level);
    ctx.beginPath();

    const shrunk = polygon.map(([x, y]): [number, number] => [
      center[0] + (x - center[0]) * (1 - t),
      center[1] + (y - center[1]) * (1 - t),
    ]);

    ctx.moveTo(shrunk[0][0], shrunk[0][1]);
    for (let i = 1; i < shrunk.length; i++) {
      ctx.lineTo(shrunk[i][0], shrunk[i][1]);
    }
    ctx.closePath();
    ctx.stroke();
  }

  ctx.restore();
}
