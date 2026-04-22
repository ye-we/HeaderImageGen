import type { RenderContext } from '../render';
import { rngRange } from '../lib/prng';
import { hexToRgb, rgbToHex, makeGradient } from '../lib/palettes';
import { drawGlyph } from '../lib/glyph';

export function renderAttractor(rc: RenderContext) {
  const { ctx, width, height, rng, palette, theme, zone } = rc;

  // Clifford attractor params
  const a = rngRange(rng, -2.5, 2.5);
  const b = rngRange(rng, -2.5, 2.5);
  const c = rngRange(rng, -2.5, 2.5);
  const d = rngRange(rng, -2.5, 2.5);

  // De Jong attractor params
  const a2 = rngRange(rng, -2.5, 2.5);
  const b2 = rngRange(rng, -2.5, 2.5);
  const c2 = rngRange(rng, -2.5, 2.5);
  const d2 = rngRange(rng, -2.5, 2.5);

  const iterations1 = 350000;
  const iterations2 = 150000;

  // Accumulation buffers
  const buf1 = new Uint32Array(width * height);
  const buf2 = new Uint32Array(width * height);

  // Run Clifford attractor
  let x = 0.1, y = 0.1;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

  // First pass: find bounds
  for (let i = 0; i < 1000; i++) {
    const nx = Math.sin(a * y) + c * Math.cos(a * x);
    const ny = Math.sin(b * x) + d * Math.cos(b * y);
    x = nx; y = ny;
    if (i > 100) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }

  // Add padding
  const rangeX = (maxX - minX) || 1;
  const rangeY = (maxY - minY) || 1;
  const padX = rangeX * 0.1;
  const padY = rangeY * 0.1;
  minX -= padX; maxX += padX;
  minY -= padY; maxY += padY;

  // Map to canvas coordinates respecting zone
  const mapX = (v: number) => Math.floor(zone.x + ((v - minX) / (maxX - minX)) * zone.w);
  const mapY = (v: number) => Math.floor(zone.y + ((v - minY) / (maxY - minY)) * zone.h);

  // Second pass: accumulate
  let max1 = 0;
  for (let i = 0; i < iterations1; i++) {
    const nx = Math.sin(a * y) + c * Math.cos(a * x);
    const ny = Math.sin(b * x) + d * Math.cos(b * y);
    x = nx; y = ny;

    const px = mapX(x);
    const py = mapY(y);
    if (px >= 0 && px < width && py >= 0 && py < height) {
      const idx = py * width + px;
      buf1[idx]++;
      if (buf1[idx] > max1) max1 = buf1[idx];
    }
  }

  // Run De Jong attractor
  x = 0.1; y = 0.1;
  let djMinX = Infinity, djMaxX = -Infinity, djMinY = Infinity, djMaxY = -Infinity;
  for (let i = 0; i < 1000; i++) {
    const nx = Math.sin(a2 * y) - Math.cos(b2 * x);
    const ny = Math.sin(c2 * x) - Math.cos(d2 * y);
    x = nx; y = ny;
    if (i > 100) {
      djMinX = Math.min(djMinX, x); djMaxX = Math.max(djMaxX, x);
      djMinY = Math.min(djMinY, y); djMaxY = Math.max(djMaxY, y);
    }
  }
  const djRangeX = (djMaxX - djMinX) || 1;
  const djRangeY = (djMaxY - djMinY) || 1;
  djMinX -= djRangeX * 0.1; djMaxX += djRangeX * 0.1;
  djMinY -= djRangeY * 0.1; djMaxY += djRangeY * 0.1;

  const mapX2 = (v: number) => Math.floor(zone.x + ((v - djMinX) / (djMaxX - djMinX)) * zone.w);
  const mapY2 = (v: number) => Math.floor(zone.y + ((v - djMinY) / (djMaxY - djMinY)) * zone.h);

  let max2 = 0;
  for (let i = 0; i < iterations2; i++) {
    const nx = Math.sin(a2 * y) - Math.cos(b2 * x);
    const ny = Math.sin(c2 * x) - Math.cos(d2 * y);
    x = nx; y = ny;

    const px = mapX2(x);
    const py = mapY2(y);
    if (px >= 0 && px < width && py >= 0 && py < height) {
      const idx = py * width + px;
      buf2[idx]++;
      if (buf2[idx] > max2) max2 = buf2[idx];
    }
  }

  // Render accumulation buffers to image
  // For light themes, invert the gradient direction so dense regions go dark
  const colors = palette.colors;
  let grad1, grad2;
  if (theme.isLight) {
    // Light theme: ground → dark palette colors (reversed order for contrast)
    const darkened = colors.map(c => {
      const rgb = hexToRgb(c);
      return rgbToHex(Math.floor(rgb[0] * 0.25), Math.floor(rgb[1] * 0.25), Math.floor(rgb[2] * 0.25));
    });
    grad1 = makeGradient([theme.ground, darkened[0 % darkened.length], darkened[1 % darkened.length], darkened[2 % darkened.length]]);
    grad2 = makeGradient([theme.ground, darkened[3 % darkened.length], darkened[4 % darkened.length], darkened[5 % darkened.length]]);
  } else {
    grad1 = makeGradient([theme.ground, colors[0 % colors.length], colors[1 % colors.length], colors[2 % colors.length]]);
    grad2 = makeGradient([theme.ground, colors[3 % colors.length], colors[4 % colors.length], colors[5 % colors.length]]);
  }

  const logMax1 = Math.log(1 + max1) || 1;
  const logMax2 = Math.log(1 + max2) || 1;

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  for (let i = 0; i < width * height; i++) {
    const b1 = Math.log(1 + buf1[i]) / logMax1;
    const b2v = Math.log(1 + buf2[i]) / logMax2;

    const c1 = grad1(b1);
    const c2 = grad2(b2v);

    const pi = i * 4;
    if (theme.isLight) {
      // Multiply blend — darkens the lighter ground
      data[pi] = Math.round((c1[0] * c2[0]) / 255);
      data[pi + 1] = Math.round((c1[1] * c2[1]) / 255);
      data[pi + 2] = Math.round((c1[2] * c2[2]) / 255);
    } else {
      // Screen blend — brightens the darker ground
      data[pi] = Math.min(255, c1[0] + c2[0] - (c1[0] * c2[0]) / 255);
      data[pi + 1] = Math.min(255, c1[1] + c2[1] - (c1[1] * c2[1]) / 255);
      data[pi + 2] = Math.min(255, c1[2] + c2[2] - (c1[2] * c2[2]) / 255);
    }
    data[pi + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);

  // Lissajous accent curves
  const numCurves = 3 + Math.floor(rng() * 3);
  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.lineWidth = 0.6;

  for (let ci = 0; ci < numCurves; ci++) {
    const la = 1 + Math.floor(rng() * 5);
    const lb = 1 + Math.floor(rng() * 5);
    const delta = rng() * Math.PI;
    const color = palette.colors[Math.floor(rng() * palette.colors.length)];
    ctx.strokeStyle = color;
    ctx.beginPath();

    for (let t = 0; t < 628; t++) {
      const tt = t * 0.01;
      const lx = zone.x + zone.w * 0.5 + Math.sin(la * tt + delta) * zone.w * 0.4;
      const ly = zone.y + zone.h * 0.5 + Math.sin(lb * tt) * zone.h * 0.4;
      if (t === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Ge'ez glyphs at density maxima
  const glyphCount = 4 + Math.floor(rng() * 5);
  // Find density maxima by sampling
  const candidates: { x: number; y: number; density: number }[] = [];
  const step = 20;
  for (let py = zone.y; py < zone.y + zone.h; py += step) {
    for (let px = zone.x; px < zone.x + zone.w; px += step) {
      const idx = Math.floor(py) * width + Math.floor(px);
      if (idx >= 0 && idx < buf1.length) {
        candidates.push({ x: px, y: py, density: buf1[idx] });
      }
    }
  }
  candidates.sort((a, b) => b.density - a.density);

  for (let i = 0; i < Math.min(glyphCount, candidates.length); i++) {
    const pt = candidates[i];
    const gSize = rngRange(rng, 40, 80);
    const gIdx = Math.floor(rng() * 24);
    const gColor = palette.colors[Math.floor(rng() * palette.colors.length)];
    drawGlyph(ctx, pt.x, pt.y, gSize, gIdx, rng() * Math.PI * 2, {
      color: gColor,
      opacity: rngRange(rng, 0.06, 0.15),
      strokeWidth: 1.2,
    });
  }
}
