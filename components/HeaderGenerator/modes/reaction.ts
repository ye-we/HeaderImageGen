import type { RenderContext } from '../render';
import { rngRange, rngInt } from '../lib/prng';
import { makeGradient } from '../lib/palettes';
import { drawGlyph } from '../lib/glyph';

export function renderReaction(rc: RenderContext) {
  const { ctx, width, height, rng, noise, palette, theme } = rc;

  // Gray-Scott parameters — constrained to interesting regions
  const presets: [number, number][] = [
    [0.037, 0.06],   // spots
    [0.03, 0.062],   // stripes / worms
    [0.025, 0.06],   // coral
    [0.039, 0.058],  // mitosis
    [0.026, 0.051],  // branching
    [0.034, 0.063],  // moving spots
    [0.014, 0.054],  // chaos / solitons
    [0.018, 0.051],  // pulsing
  ];

  const preset = presets[rngInt(rng, 0, presets.length)];
  const f = preset[0] + rngRange(rng, -0.003, 0.003);
  const k = preset[1] + rngRange(rng, -0.003, 0.003);
  const Du = 0.21;
  const Dv = 0.105;
  const fk = f + k;

  // Simulation grid (1/8 resolution for performance)
  const gw = Math.ceil(width / 8);
  const gh = Math.ceil(height / 8);
  const size = gw * gh;

  // Ping-pong buffers — Float32 is sufficient and faster
  let U = new Float32Array(size);
  let V = new Float32Array(size);
  let U2 = new Float32Array(size);
  let V2 = new Float32Array(size);

  // Initialize: U=1, V=0 everywhere
  U.fill(1);

  // Seed initial V regions
  const seedCount = rngInt(rng, 8, 15);
  for (let s = 0; s < seedCount; s++) {
    const sx = rngInt(rng, gw * 0.1, gw * 0.9);
    const sy = rngInt(rng, gh * 0.1, gh * 0.9);
    const sr = rngInt(rng, 2, 5);
    for (let dy = -sr; dy <= sr; dy++) {
      for (let dx = -sr; dx <= sr; dx++) {
        const px = sx + dx;
        const py = sy + dy;
        if (px >= 0 && px < gw && py >= 0 && py < gh) {
          const idx = py * gw + px;
          U[idx] = 0.5;
          V[idx] = 0.25;
        }
      }
    }
  }

  // Glyph boundary conditions
  const glyphPositions: { gx: number; gy: number; gr: number; idx: number }[] = [];
  const glyphCount = rngInt(rng, 3, 6);
  for (let i = 0; i < glyphCount; i++) {
    glyphPositions.push({
      gx: rngInt(rng, gw * 0.15, gw * 0.85),
      gy: rngInt(rng, gh * 0.15, gh * 0.85),
      gr: rngInt(rng, 4, 10),
      idx: Math.floor(rng() * 24),
    });
  }

  // Pre-compute glyph boundary mask to avoid per-step iteration
  const glyphMask = new Uint8Array(size);
  for (const gp of glyphPositions) {
    const gr2 = gp.gr * gp.gr;
    for (let dy = -gp.gr; dy <= gp.gr; dy++) {
      for (let dx = -gp.gr; dx <= gp.gr; dx++) {
        if (dx * dx + dy * dy > gr2) continue;
        const px = gp.gx + dx;
        const py = gp.gy + dy;
        if (px >= 0 && px < gw && py >= 0 && py < gh) {
          glyphMask[py * gw + px] = 1;
        }
      }
    }
  }

  // Pre-compute neighbor offsets for wrapping to avoid modulo in hot loop
  const leftOff = new Int32Array(gw);
  const rightOff = new Int32Array(gw);
  const upOff = new Int32Array(gh);
  const downOff = new Int32Array(gh);
  for (let x = 0; x < gw; x++) {
    leftOff[x] = ((x - 1 + gw) % gw);
    rightOff[x] = ((x + 1) % gw);
  }
  for (let y = 0; y < gh; y++) {
    upOff[y] = ((y - 1 + gh) % gh) * gw;
    downOff[y] = ((y + 1) % gh) * gw;
  }

  // Simulation — capped at 2000 steps
  const steps = rngInt(rng, 1500, 2000);

  for (let step = 0; step < steps; step++) {
    for (let y = 0; y < gh; y++) {
      const row = y * gw;
      const upRow = upOff[y];
      const downRow = downOff[y];

      for (let x = 0; x < gw; x++) {
        const i = row + x;
        const u = U[i];
        const v = V[i];

        const lapU = U[row + leftOff[x]] + U[row + rightOff[x]] + U[upRow + x] + U[downRow + x] - 4 * u;
        const lapV = V[row + leftOff[x]] + V[row + rightOff[x]] + V[upRow + x] + V[downRow + x] - 4 * v;

        const uvv = u * v * v;

        let nu = u + Du * lapU - uvv + f * (1 - u);
        let nv = v + Dv * lapV + uvv - fk * v;

        // Clamp inline
        if (nu < 0) nu = 0; else if (nu > 1) nu = 1;
        if (nv < 0) nv = 0; else if (nv > 1) nv = 1;

        U2[i] = nu;
        V2[i] = nv;
      }
    }

    // Apply glyph boundary conditions via mask
    for (let i = 0; i < size; i++) {
      if (glyphMask[i]) {
        U2[i] = 1;
        V2[i] = 0;
      }
    }

    // Swap buffers
    const tmpU = U; U = U2; U2 = tmpU;
    const tmpV = V; V = V2; V2 = tmpV;
  }

  // Render to canvas with domain warping and color mapping
  const grad = makeGradient([theme.ground, palette.colors[0], palette.colors[1], palette.colors[2], palette.colors[3 % palette.colors.length]]);

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const warpAmp = rngRange(rng, 10, 25);
  const warpFreq = rngRange(rng, 0.003, 0.008);

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      // Domain warp the lookup
      const wx = px + (noise(px * warpFreq, py * warpFreq) - 0.5) * warpAmp;
      const wy = py + (noise(px * warpFreq + 100, py * warpFreq + 100) - 0.5) * warpAmp;

      // Bilinear interpolation from grid
      const gx = (wx / width) * gw;
      const gy = (wy / height) * gh;
      const gxi = Math.max(0, Math.min(gw - 2, Math.floor(gx)));
      const gyi = Math.max(0, Math.min(gh - 2, Math.floor(gy)));
      const fx = gx - gxi;
      const fy = gy - gyi;

      const i00 = gyi * gw + gxi;
      const i10 = i00 + 1;
      const i01 = i00 + gw;
      const i11 = i01 + 1;

      const v = V[i00] * (1 - fx) * (1 - fy) +
                V[i10] * fx * (1 - fy) +
                V[i01] * (1 - fx) * fy +
                V[i11] * fx * fy;

      const color = grad(v * 3);
      const pi = (py * width + px) * 4;
      data[pi] = color[0];
      data[pi + 1] = color[1];
      data[pi + 2] = color[2];
      data[pi + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  // Contour lines at V thresholds
  const contourColor = theme.isLight ? 'rgba(30,20,10,0.08)' : 'rgba(255,240,200,0.06)';
  ctx.strokeStyle = contourColor;
  ctx.lineWidth = 0.6;

  const contourThresholds = [0.08, 0.15, 0.22];
  for (const thresh of contourThresholds) {
    ctx.beginPath();
    for (let gy = 1; gy < gh - 1; gy++) {
      for (let gx = 1; gx < gw - 1; gx++) {
        const v = V[gy * gw + gx];
        const vr = V[gy * gw + gx + 1];
        const vb = V[(gy + 1) * gw + gx];
        if ((v - thresh) * (vr - thresh) < 0 || (v - thresh) * (vb - thresh) < 0) {
          const px = (gx / gw) * width;
          const py = (gy / gh) * height;
          ctx.moveTo(px, py);
          ctx.lineTo(px + 4, py + 4);
        }
      }
    }
    ctx.stroke();
  }

  // Render ghost glyphs at the boundary condition positions
  for (const gp of glyphPositions) {
    const px = (gp.gx / gw) * width;
    const py = (gp.gy / gh) * height;
    const gSize = rngRange(rng, 80, 140);
    drawGlyph(ctx, px, py, gSize, gp.idx, rng() * Math.PI * 2, {
      color: theme.isLight ? theme.ground : palette.colors[rngInt(rng, 0, palette.colors.length)],
      opacity: rngRange(rng, 0.06, 0.12),
      strokeWidth: 1.5,
    });
  }
}
