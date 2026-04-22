export interface Palette {
  name: string;
  colors: string[];
}

export interface Theme {
  name: string;
  ground: string;
  bg: string;
  grain: number;
  vig: number;
  isLight: boolean;
}

export interface Composition {
  name: string;
  zone: [number, number, number, number]; // [x1, y1, x2, y2] in 0-1 normalized
  feather: number; // fraction of canvas to feather
}

// Separated black and white palettes
const WHITE_COLORS = ['#ffffff', '#f0f0f0', '#e0e0e0', '#d0d0d0', '#c0c0c0', '#b0b0b0'];
const BLACK_COLORS = ['#1a1a1a', '#2a2a2a', '#3a3a3a', '#4a4a4a', '#5a5a5a', '#6a6a6a'];

// Accent color sets
const EMERALD_COLORS = ['#2d6a4f', '#40916c', '#52b788', '#74c69d', '#95d5b2', '#b7e4c7'];
const PURPLE_COLORS = ['#7b4f9e', '#9d6ec1', '#b48ad4', '#c9a6e2', '#dcc0ee', '#ead4f7'];

export type ColorMix = { white: number; black: number; emerald: number; purple: number }; // 0-100 each

const COLOR_CHANNELS: { key: keyof ColorMix; colors: string[] }[] = [
  { key: 'white', colors: WHITE_COLORS },
  { key: 'black', colors: BLACK_COLORS },
  { key: 'emerald', colors: EMERALD_COLORS },
  { key: 'purple', colors: PURPLE_COLORS },
];

// Build palette from color mix. Each channel's dominance controls how many
// copies of its color set enter the palette (0 = none, 100 = 6 copies).
export function buildPalette(mix: ColorMix): Palette {
  const colors: string[] = [];
  const parts: string[] = [];

  for (const ch of COLOR_CHANNELS) {
    const val = mix[ch.key];
    if (val > 0) {
      const reps = Math.max(1, Math.round((val / 100) * 6));
      for (let i = 0; i < reps; i++) colors.push(...ch.colors);
      parts.push(`${ch.key}:${val}`);
    }
  }

  // Fallback if everything is 0
  if (colors.length === 0) {
    colors.push(...WHITE_COLORS, ...BLACK_COLORS);
    parts.push('mono');
  }

  return { name: parts.join('+'), colors };
}

// Keep PALETTES export for backward compat
export const PALETTES: Palette[] = [
  { name: 'Mono', colors: [...WHITE_COLORS, ...BLACK_COLORS] },
];

export const THEMES: Theme[] = [
  { name: 'Dark', ground: '#080604', bg: '#0d0a07', grain: 30, vig: 0.65, isLight: false },
  { name: 'Deeper', ground: '#030302', bg: '#050403', grain: 20, vig: 0.84, isLight: false },
  { name: 'Ember', ground: '#0f0805', bg: '#140b07', grain: 40, vig: 0.52, isLight: false },
  { name: 'Ash', ground: '#0e0d0c', bg: '#131210', grain: 22, vig: 0.60, isLight: false },
  { name: 'Parchment', ground: '#f0e6d2', bg: '#e8dcc4', grain: 18, vig: 0.26, isLight: true },
  { name: 'Linen', ground: '#faf4e8', bg: '#f2eadc', grain: 14, vig: 0.16, isLight: true },
  { name: 'White', ground: '#ffffff', bg: '#f5f5f5', grain: 10, vig: 0.12, isLight: true },
  { name: 'Amber', ground: '#1a1408', bg: '#221a0c', grain: 35, vig: 0.58, isLight: false },
  { name: 'Slate', ground: '#0a0c10', bg: '#0e1118', grain: 18, vig: 0.62, isLight: false },
  { name: 'Sepia', ground: '#1c1510', bg: '#241c14', grain: 28, vig: 0.55, isLight: false },
  { name: 'Obsidian', ground: '#000000', bg: '#050505', grain: 12, vig: 0.90, isLight: false },
];

export const COMPOSITIONS: Composition[] = [
  { name: 'left-bleed', zone: [0, 0, 0.55, 1], feather: 0.15 },
  { name: 'bottom-wash', zone: [0, 0.4, 1, 1], feather: 0.15 },
  { name: 'right-bleed', zone: [0.45, 0, 1, 1], feather: 0.15 },
  { name: 'horizon', zone: [0, 0.28, 1, 0.74], feather: 0.12 },
  { name: 'full', zone: [0, 0, 1, 1], feather: 0 },
];

export type ModeName = 'attractor' | 'tessellation' | 'reaction' | 'celestial' | 'warp' | 'mosaic' | 'erosion' | 'dendrite' | 'interference' | 'weave' | 'scatter' | 'fracture';
export type ThemeName = 'Dark' | 'Deeper' | 'Ember' | 'Ash' | 'Parchment' | 'Linen' | 'White' | 'Amber' | 'Slate' | 'Sepia' | 'Obsidian';
export type FormatName = 'blog' | 'og' | 'instagram' | 'telegram';

export const FORMATS: Record<FormatName, { width: number; height: number }> = {
  blog: { width: 1600, height: 500 },
  og: { width: 1200, height: 630 },
  instagram: { width: 1080, height: 1080 },
  telegram: { width: 1280, height: 720 },
};

// Color utilities
export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

export function lerpColor(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * t),
    Math.round(c1[1] + (c2[1] - c1[1]) * t),
    Math.round(c1[2] + (c2[2] - c1[2]) * t),
  ];
}

export function makeGradient(colors: string[]): (t: number) => [number, number, number] {
  const rgbs = colors.map(hexToRgb);
  return (t: number) => {
    const ct = Math.max(0, Math.min(1, t));
    const seg = ct * (rgbs.length - 1);
    const i = Math.min(Math.floor(seg), rgbs.length - 2);
    const f = seg - i;
    return lerpColor(rgbs[i], rgbs[i + 1], f);
  };
}
