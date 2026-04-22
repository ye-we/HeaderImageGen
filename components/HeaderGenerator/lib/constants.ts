import type { ModeName, ThemeName, FormatName } from './palettes';
import type { CompositionName } from '../render';

export const MODES: { key: ModeName; label: string }[] = [
  { key: 'attractor', label: 'Attractor' },
  { key: 'tessellation', label: 'Tessellation' },
  { key: 'reaction', label: 'Reaction' },
  { key: 'celestial', label: 'Celestial' },
  { key: 'warp', label: 'Warp' },
  { key: 'mosaic', label: 'Mosaic' },
  { key: 'erosion', label: 'Erosion' },
  { key: 'dendrite', label: 'Dendrite' },
  { key: 'interference', label: 'Interference' },
  { key: 'weave', label: 'Weave' },
  { key: 'scatter', label: 'Scatter' },
  { key: 'fracture', label: 'Fracture' },
];

export const THEME_LIST: { key: ThemeName; label: string }[] = [
  { key: 'Dark', label: 'Dark' },
  { key: 'Deeper', label: 'Deeper' },
  { key: 'Ember', label: 'Ember' },
  { key: 'Ash', label: 'Ash' },
  { key: 'Amber', label: 'Amber' },
  { key: 'Slate', label: 'Slate' },
  { key: 'Sepia', label: 'Sepia' },
  { key: 'Obsidian', label: 'Obsidian' },
  { key: 'Parchment', label: 'Parchment' },
  { key: 'Linen', label: 'Linen' },
  { key: 'White', label: 'White' },
];

export const FORMAT_LIST: { key: FormatName; label: string; desc: string }[] = [
  { key: 'blog', label: 'Blog', desc: '1600\u00d7500' },
  { key: 'og', label: 'OG', desc: '1200\u00d7630' },
  { key: 'instagram', label: 'IG', desc: '1080\u00d71080' },
  { key: 'telegram', label: 'TG', desc: '1280\u00d7720' },
];

export const COMP_LIST: { key: CompositionName; label: string }[] = [
  { key: 'auto', label: 'Auto' },
  { key: 'left-bleed', label: 'Left' },
  { key: 'right-bleed', label: 'Right' },
  { key: 'bottom-wash', label: 'Bottom' },
  { key: 'horizon', label: 'Horizon' },
  { key: 'full', label: 'Full' },
];

export const MAX_HISTORY = 20;
