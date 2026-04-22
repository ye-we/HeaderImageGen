import { mkRng } from './prng';

// 2D value noise with seeded permutation table
export function makeNoise(seed: number): (x: number, y: number) => number {
  const rng = mkRng(seed);
  const size = 256;
  const perm = new Uint8Array(512);
  const grad = new Float64Array(size);

  // Build permutation table
  const p = new Uint8Array(size);
  for (let i = 0; i < size; i++) p[i] = i;
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  // Random gradient values
  for (let i = 0; i < size; i++) grad[i] = rng() * 2 - 1;

  // Smooth interpolation
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a: number, b: number, t: number) => a + t * (b - a);

  return (x: number, y: number): number => {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);

    const u = fade(xf);
    const v = fade(yf);

    const aa = perm[perm[xi] + yi];
    const ab = perm[perm[xi] + yi + 1];
    const ba = perm[perm[xi + 1] + yi];
    const bb = perm[perm[xi + 1] + yi + 1];

    return lerp(
      lerp(grad[aa], grad[ba], u),
      lerp(grad[ab], grad[bb], u),
      v
    ) * 0.5 + 0.5; // normalize to [0,1]
  };
}

// Multi-octave fractal noise
export function makeOctaveNoise(
  noise: (x: number, y: number) => number,
  octaves: number,
  lacunarity = 2.0,
  gain = 0.5
): (x: number, y: number) => number {
  return (x: number, y: number): number => {
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let maxAmp = 0;

    for (let i = 0; i < octaves; i++) {
      value += noise(x * frequency, y * frequency) * amplitude;
      maxAmp += amplitude;
      amplitude *= gain;
      frequency *= lacunarity;
    }

    return value / maxAmp;
  };
}

// Triple-nested domain warping
export function domainWarp(
  noise: (x: number, y: number) => number,
  x: number,
  y: number,
  freq1: number,
  freq2: number,
  freq3: number,
  amp1: number,
  amp2: number,
  ox1: number,
  oy1: number,
  ox2: number,
  oy2: number
): number {
  const qx = noise(x * freq1 + ox1, y * freq1 + oy1);
  const qy = noise(x * freq1 + ox1 + 5.2, y * freq1 + oy1 + 1.3);

  const rx = noise((x + qx * amp1) * freq2 + ox2, (y + qy * amp1) * freq2 + oy2);
  const ry = noise((x + qx * amp1) * freq2 + ox2 + 1.7, (y + qy * amp1) * freq2 + oy2 + 9.2);

  return noise((x + rx * amp2) * freq3, (y + ry * amp2) * freq3);
}
