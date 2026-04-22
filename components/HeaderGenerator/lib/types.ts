import type { ModeName, ThemeName, FormatName, ColorMix } from './palettes';
import type { CompositionName } from '../render';

export interface Preset {
  name: string;
  mode: ModeName;
  theme: ThemeName;
  format: FormatName;
  composition: CompositionName;
  colorMix: ColorMix;
  overlayText: string;
}

export interface Favorite {
  seed: number;
  mode: ModeName;
  theme: ThemeName;
  format: FormatName;
  composition: CompositionName;
  colorMix: ColorMix;
  overlayText: string;
  thumbnail: string;
  savedAt: number;
}
