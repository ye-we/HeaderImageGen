import { mkRng, rngInt } from './lib/prng';
import { makeNoise } from './lib/noise';
import {
  THEMES, COMPOSITIONS, FORMATS,
  buildPalette,
  type ColorMix, type ModeName, type ThemeName, type FormatName, type Palette, type Theme, type Composition,
} from './lib/palettes';
import { renderAttractor } from './modes/attractor';
import { renderTessellation } from './modes/tessellation';
import { renderReaction } from './modes/reaction';
import { renderCelestial } from './modes/celestial';
import { renderWarp } from './modes/warp';
import { renderMosaic } from './modes/mosaic';
import { renderErosion } from './modes/erosion';
import { renderDendrite } from './modes/dendrite';
import { renderInterference } from './modes/interference';
import { renderWeave } from './modes/weave';
import { renderScatter } from './modes/scatter';
import { renderFracture } from './modes/fracture';

export type CompositionName = 'auto' | 'left-bleed' | 'bottom-wash' | 'right-bleed' | 'horizon' | 'full';

export interface RenderOptions {
  seed: number;
  mode: ModeName;
  theme: ThemeName;
  format: FormatName;
  colorMix: ColorMix;
  composition?: CompositionName;
  overlayText?: string;
}

export interface RenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  rng: () => number;
  noise: (x: number, y: number) => number;
  palette: Palette;
  theme: Theme;
  composition: Composition;
  zone: { x: number; y: number; w: number; h: number };
}

const MODE_RENDERERS: Record<ModeName, (rc: RenderContext) => void> = {
  attractor: renderAttractor,
  tessellation: renderTessellation,
  reaction: renderReaction,
  celestial: renderCelestial,
  warp: renderWarp,
  mosaic: renderMosaic,
  erosion: renderErosion,
  dendrite: renderDendrite,
  interference: renderInterference,
  weave: renderWeave,
  scatter: renderScatter,
  fracture: renderFracture,
};

export function render(canvas: HTMLCanvasElement, options: RenderOptions) {
  const { seed, mode, theme: themeName, format, colorMix, composition: compOverride, overlayText } = options;
  const { width, height } = FORMATS[format];

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const rng = mkRng(seed);
  const noise = makeNoise(seed + 7919); // offset seed for noise independence

  const palette = buildPalette(colorMix);

  // Select theme
  const theme = THEMES.find(t => t.name === themeName) || THEMES[0];

  // Select composition
  let composition: Composition;
  if (compOverride && compOverride !== 'auto') {
    composition = COMPOSITIONS.find(c => c.name === compOverride) || COMPOSITIONS[4];
  } else {
    const compIndex = rngInt(rng, 0, COMPOSITIONS.length);
    const fullModes: ModeName[] = ['attractor', 'warp', 'reaction', 'erosion', 'interference', 'scatter', 'weave'];
    composition = fullModes.includes(mode)
      ? (rng() > 0.4 ? COMPOSITIONS[4] : COMPOSITIONS[compIndex])
      : COMPOSITIONS[compIndex];
  }

  // Compute zone in pixels
  const zone = {
    x: Math.floor(composition.zone[0] * width),
    y: Math.floor(composition.zone[1] * height),
    w: Math.floor((composition.zone[2] - composition.zone[0]) * width),
    h: Math.floor((composition.zone[3] - composition.zone[1]) * height),
  };

  const rc: RenderContext = { ctx, width, height, rng, noise, palette, theme, composition, zone };

  // 1. Fill ground
  ctx.fillStyle = theme.ground;
  ctx.fillRect(0, 0, width, height);

  // 2-4. Render mode to offscreen canvas, apply zone feathering, composite
  const artCanvas = new OffscreenCanvas(width, height);
  const artCtx = artCanvas.getContext('2d')!;
  artCtx.clearRect(0, 0, width, height);

  const artRc: RenderContext = { ...rc, ctx: artCtx as unknown as CanvasRenderingContext2D };
  MODE_RENDERERS[mode](artRc);

  // Apply zone feathering if not full
  if (composition.feather > 0) {
    applyZoneFeather(artCanvas, width, height, composition);
  }

  // Composite art onto main canvas
  ctx.drawImage(artCanvas, 0, 0);

  // 5. Vignette
  applyVignette(ctx, width, height, theme);

  // 6. Grain
  applyGrain(ctx, width, height, theme, seed);

  // 7. Overlay text
  renderOverlay(ctx, width, height, theme, overlayText);
}

function applyZoneFeather(
  canvas: OffscreenCanvas,
  width: number,
  height: number,
  comp: Composition
) {
  const ctx = canvas.getContext('2d')!;
  const [x1, y1, x2, y2] = comp.zone;
  const feather = comp.feather;

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  for (let py = 0; py < height; py++) {
    const ny = py / height;
    for (let px = 0; px < width; px++) {
      const nx = px / width;
      let alpha = 1;

      // Feather at zone boundaries
      if (nx < x1) alpha = 0;
      else if (nx < x1 + feather) alpha = Math.min(alpha, (nx - x1) / feather);

      if (nx > x2) alpha = 0;
      else if (nx > x2 - feather) alpha = Math.min(alpha, (x2 - nx) / feather);

      if (ny < y1) alpha = 0;
      else if (ny < y1 + feather) alpha = Math.min(alpha, (ny - y1) / feather);

      if (ny > y2) alpha = 0;
      else if (ny > y2 - feather) alpha = Math.min(alpha, (y2 - ny) / feather);

      // Smooth the feather
      alpha = alpha * alpha * (3 - 2 * alpha); // smoothstep

      if (alpha < 1) {
        const i = (py * width + px) * 4;
        data[i + 3] = Math.round(data[i + 3] * alpha);
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

function applyVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: Theme
) {
  const cx = width / 2;
  const cy = height / 2;
  const maxR = Math.sqrt(cx * cx + cy * cy);

  const grad = ctx.createRadialGradient(cx, cy, maxR * 0.3, cx, cy, maxR);
  const vigColor = theme.ground;
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, vigColor);

  ctx.save();
  ctx.globalAlpha = theme.vig;
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function applyGrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: Theme,
  seed: number
) {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const strength = theme.grain;

  // LCG noise
  let lcg = seed | 1;
  const nextLcg = () => {
    lcg = (lcg * 1664525 + 1013904223) & 0xffffffff;
    return (lcg >>> 16) / 65536; // 0-1
  };

  // Parchment + dark themes get warm grain, Linen/White get neutral grain
  const warmGrain = !theme.isLight || theme.name === 'Parchment' || theme.name === 'Linen';
  const gMul = warmGrain ? 0.8 : 1.0;
  const bMul = warmGrain ? 0.55 : 1.0;

  for (let i = 0; i < data.length; i += 4) {
    const n = (nextLcg() - 0.5) * strength;
    data[i] = Math.max(0, Math.min(255, data[i] + n));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n * gMul));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n * bMul));
  }

  ctx.putImageData(imageData, 0, 0);
}

function renderOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: Theme,
  text?: string
) {
  const label = text ?? 'SCHOLARXIV';
  if (!label) return;

  const textColor = theme.isLight ? '#1a1a1a' : '#ffffff';
  const fontSize = Math.max(12, Math.round(width * 0.011));

  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = textColor;
  ctx.font = `bold ${fontSize}px "DM Mono", "Courier New", monospace`;
  ctx.textBaseline = 'bottom';
  ctx.letterSpacing = '0.25em';

  ctx.textAlign = 'left';
  ctx.fillText(label.toUpperCase(), fontSize * 2, height - fontSize * 1.5);

  ctx.restore();
}
