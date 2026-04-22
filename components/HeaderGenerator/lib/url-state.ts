import type { ColorMix, ModeName, ThemeName, FormatName } from './palettes';
import type { CompositionName } from '../render';

export function stateToParams(s: {
  seed: number; mode: ModeName; theme: ThemeName; format: FormatName;
  composition: CompositionName; colorMix: ColorMix; overlayText: string;
}): string {
  const p = new URLSearchParams();
  p.set('s', String(s.seed));
  p.set('m', s.mode);
  p.set('t', s.theme);
  p.set('f', s.format);
  p.set('c', s.composition);
  p.set('w', String(s.colorMix.white));
  p.set('b', String(s.colorMix.black));
  p.set('e', String(s.colorMix.emerald));
  p.set('p', String(s.colorMix.purple));
  if (s.overlayText !== 'SCHOLARXIV') p.set('o', s.overlayText);
  return p.toString();
}

export function paramsToState(search: string) {
  const p = new URLSearchParams(search);
  return {
    seed: p.has('s') ? Number(p.get('s')) : null,
    mode: (p.get('m') as ModeName) || null,
    theme: (p.get('t') as ThemeName) || null,
    format: (p.get('f') as FormatName) || null,
    composition: (p.get('c') as CompositionName) || null,
    colorMix: p.has('w') ? {
      white: Number(p.get('w')), black: Number(p.get('b')),
      emerald: Number(p.get('e')), purple: Number(p.get('p')),
    } : null,
    overlayText: p.get('o') || null,
  };
}
