// Abstract marks inspired by Ge'ez fidel structural vocabulary.
// NOT readable letters — gestural marks referencing vertical stems,
// horizontal crossbars, curved bowls, diacritical dots, subscript hooks.
// Each mark is defined as path commands in normalized [0,1] space.

type PathCmd =
  | ['M', number, number]
  | ['L', number, number]
  | ['Q', number, number, number, number]
  | ['A', number, number, number, number]; // arc: cx, cy, r, sweep (radians)

// 24 abstract marks
const MARKS: PathCmd[][] = [
  // 0: vertical stem with crossbar
  [['M', 0.5, 0.1], ['L', 0.5, 0.9], ['M', 0.25, 0.35], ['L', 0.75, 0.35]],
  // 1: curved bowl with stem
  [['M', 0.3, 0.15], ['L', 0.3, 0.7], ['Q', 0.3, 0.9, 0.55, 0.9], ['Q', 0.8, 0.9, 0.8, 0.65]],
  // 2: double curve (s-shape)
  [['M', 0.2, 0.15], ['Q', 0.8, 0.25, 0.5, 0.5], ['Q', 0.2, 0.75, 0.8, 0.85]],
  // 3: three horizontal bars
  [['M', 0.2, 0.2], ['L', 0.8, 0.2], ['M', 0.2, 0.5], ['L', 0.8, 0.5], ['M', 0.2, 0.8], ['L', 0.8, 0.8]],
  // 4: triangle with tail
  [['M', 0.5, 0.1], ['L', 0.2, 0.6], ['L', 0.8, 0.6], ['L', 0.5, 0.1], ['M', 0.5, 0.6], ['L', 0.5, 0.95]],
  // 5: circle with dot
  [['A', 0.5, 0.45, 0.28, 6.28], ['A', 0.5, 0.45, 0.04, 6.28]],
  // 6: hook descender
  [['M', 0.35, 0.1], ['L', 0.35, 0.6], ['Q', 0.35, 0.9, 0.65, 0.9], ['M', 0.35, 0.35], ['L', 0.7, 0.35]],
  // 7: angular zigzag
  [['M', 0.15, 0.2], ['L', 0.45, 0.5], ['L', 0.15, 0.8], ['M', 0.55, 0.2], ['L', 0.85, 0.5], ['L', 0.55, 0.8]],
  // 8: calligraphic swoosh
  [['M', 0.1, 0.7], ['Q', 0.3, 0.1, 0.5, 0.4], ['Q', 0.7, 0.7, 0.9, 0.3]],
  // 9: cross with curves
  [['M', 0.5, 0.1], ['L', 0.5, 0.9], ['M', 0.15, 0.5], ['Q', 0.5, 0.3, 0.85, 0.5]],
  // 10: inverted U with serifs
  [['M', 0.2, 0.85], ['L', 0.2, 0.3], ['Q', 0.2, 0.1, 0.5, 0.1], ['Q', 0.8, 0.1, 0.8, 0.3], ['L', 0.8, 0.85], ['M', 0.1, 0.85], ['L', 0.35, 0.85], ['M', 0.65, 0.85], ['L', 0.9, 0.85]],
  // 11: diagonal slash with dots
  [['M', 0.2, 0.8], ['L', 0.8, 0.2], ['A', 0.3, 0.35, 0.04, 6.28], ['A', 0.7, 0.65, 0.04, 6.28]],
  // 12: branching Y
  [['M', 0.5, 0.9], ['L', 0.5, 0.45], ['L', 0.2, 0.1], ['M', 0.5, 0.45], ['L', 0.8, 0.1]],
  // 13: wave with bar
  [['M', 0.1, 0.5], ['Q', 0.3, 0.2, 0.5, 0.5], ['Q', 0.7, 0.8, 0.9, 0.5], ['M', 0.1, 0.8], ['L', 0.9, 0.8]],
  // 14: nested bowls
  [['M', 0.2, 0.2], ['Q', 0.2, 0.7, 0.5, 0.7], ['Q', 0.8, 0.7, 0.8, 0.2], ['M', 0.3, 0.25], ['Q', 0.3, 0.55, 0.5, 0.55], ['Q', 0.7, 0.55, 0.7, 0.25]],
  // 15: diacritical cluster (dots)
  [['A', 0.3, 0.3, 0.05, 6.28], ['A', 0.7, 0.3, 0.05, 6.28], ['A', 0.5, 0.55, 0.05, 6.28], ['A', 0.5, 0.8, 0.05, 6.28]],
  // 16: angular bracket pair
  [['M', 0.4, 0.1], ['L', 0.15, 0.5], ['L', 0.4, 0.9], ['M', 0.6, 0.1], ['L', 0.85, 0.5], ['L', 0.6, 0.9]],
  // 17: stem with double hook
  [['M', 0.4, 0.1], ['L', 0.4, 0.9], ['Q', 0.4, 0.6, 0.7, 0.55], ['M', 0.4, 0.75], ['Q', 0.4, 0.75, 0.7, 0.8]],
  // 18: spiral inward
  [['M', 0.8, 0.5], ['Q', 0.8, 0.15, 0.5, 0.15], ['Q', 0.2, 0.15, 0.2, 0.5], ['Q', 0.2, 0.75, 0.5, 0.75], ['Q', 0.65, 0.75, 0.65, 0.5]],
  // 19: subscript hook with bar
  [['M', 0.2, 0.3], ['L', 0.8, 0.3], ['M', 0.6, 0.3], ['L', 0.6, 0.7], ['Q', 0.6, 0.9, 0.4, 0.9]],
  // 20: asterisk-like radiating
  [['M', 0.5, 0.15], ['L', 0.5, 0.85], ['M', 0.18, 0.32], ['L', 0.82, 0.68], ['M', 0.18, 0.68], ['L', 0.82, 0.32]],
  // 21: angular step pattern
  [['M', 0.15, 0.8], ['L', 0.15, 0.5], ['L', 0.4, 0.5], ['L', 0.4, 0.25], ['L', 0.65, 0.25], ['L', 0.65, 0.1], ['L', 0.85, 0.1]],
  // 22: double arc
  [['M', 0.15, 0.6], ['Q', 0.5, 0.1, 0.85, 0.6], ['M', 0.25, 0.75], ['Q', 0.5, 0.4, 0.75, 0.75]],
  // 23: cross-hatch grid
  [['M', 0.2, 0.2], ['L', 0.8, 0.8], ['M', 0.8, 0.2], ['L', 0.2, 0.8], ['M', 0.5, 0.15], ['L', 0.5, 0.85], ['M', 0.15, 0.5], ['L', 0.85, 0.5]],
];

export interface GlyphOptions {
  color?: string;
  opacity?: number;
  strokeWidth?: number;
  fill?: boolean;
}

export function drawGlyph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  index: number,
  rotation = 0,
  options: GlyphOptions = {}
) {
  const {
    color = '#ffffff',
    opacity = 0.3,
    strokeWidth = 1.5,
    fill = false,
  } = options;

  const mark = MARKS[((index % MARKS.length) + MARKS.length) % MARKS.length];

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const half = size / 2;
  const s = (nx: number, ny: number): [number, number] => [
    (nx - 0.5) * size,
    (ny - 0.5) * size,
  ];

  ctx.beginPath();
  let hasStroke = false;

  for (const cmd of mark) {
    switch (cmd[0]) {
      case 'M': {
        const [px, py] = s(cmd[1], cmd[2]);
        ctx.moveTo(px, py);
        hasStroke = true;
        break;
      }
      case 'L': {
        const [px, py] = s(cmd[1], cmd[2]);
        ctx.lineTo(px, py);
        break;
      }
      case 'Q': {
        const [cpx, cpy] = s(cmd[1], cmd[2]);
        const [px, py] = s(cmd[3], cmd[4]);
        ctx.quadraticCurveTo(cpx, cpy, px, py);
        break;
      }
      case 'A': {
        // Arc: cx, cy (normalized), radius (normalized), sweep
        const [cx, cy] = s(cmd[1], cmd[2]);
        const r = cmd[3] * size;
        if (hasStroke) {
          ctx.stroke();
          ctx.beginPath();
        }
        ctx.arc(cx, cy, r, 0, cmd[4]);
        if (fill) {
          ctx.fill();
        } else {
          ctx.stroke();
        }
        ctx.beginPath();
        hasStroke = false;
        break;
      }
    }
  }

  if (hasStroke) {
    if (fill) ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// Warped glyph — displaces path points through a warp function before drawing
export function drawWarpedGlyph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  index: number,
  rotation: number,
  warpFn: (wx: number, wy: number) => [number, number],
  options: GlyphOptions = {}
) {
  const {
    color = '#ffffff',
    opacity = 0.3,
    strokeWidth = 1.5,
    fill = false,
  } = options;

  const mark = MARKS[((index % MARKS.length) + MARKS.length) % MARKS.length];

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);

  const s = (nx: number, ny: number): [number, number] => {
    let lx = (nx - 0.5) * size;
    let ly = (ny - 0.5) * size;
    // Rotate
    const rx = lx * cos - ly * sin;
    const ry = lx * sin + ly * cos;
    // Translate to world coords
    const wx = x + rx;
    const wy = y + ry;
    // Apply warp
    return warpFn(wx, wy);
  };

  ctx.beginPath();
  let hasStroke = false;

  for (const cmd of mark) {
    switch (cmd[0]) {
      case 'M': {
        const [px, py] = s(cmd[1], cmd[2]);
        ctx.moveTo(px, py);
        hasStroke = true;
        break;
      }
      case 'L': {
        const [px, py] = s(cmd[1], cmd[2]);
        ctx.lineTo(px, py);
        break;
      }
      case 'Q': {
        const [cpx, cpy] = s(cmd[1], cmd[2]);
        const [px, py] = s(cmd[3], cmd[4]);
        ctx.quadraticCurveTo(cpx, cpy, px, py);
        break;
      }
      case 'A': {
        // For warped arcs, approximate with line segments
        const cx = cmd[1], cy = cmd[2], r = cmd[3], sweep = cmd[4];
        if (hasStroke) {
          ctx.stroke();
          ctx.beginPath();
        }
        const steps = 24;
        for (let i = 0; i <= steps; i++) {
          const angle = (i / steps) * sweep;
          const nx = cx + Math.cos(angle) * r;
          const ny = cy + Math.sin(angle) * r;
          const [px, py] = s(nx, ny);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        if (fill) ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        hasStroke = false;
        break;
      }
    }
  }

  if (hasStroke) {
    if (fill) ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export const GLYPH_COUNT = MARKS.length;
