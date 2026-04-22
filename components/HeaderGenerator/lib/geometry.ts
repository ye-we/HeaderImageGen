// Poisson disk sampling (Bridson's algorithm)
export function poissonDisk(
  width: number,
  height: number,
  minDist: number,
  rng: () => number,
  maxAttempts = 30
): [number, number][] {
  const cellSize = minDist / Math.SQRT2;
  const gridW = Math.ceil(width / cellSize);
  const gridH = Math.ceil(height / cellSize);
  const grid: (number | null)[] = new Array(gridW * gridH).fill(null);
  const points: [number, number][] = [];
  const active: number[] = [];

  const gridIndex = (x: number, y: number) => {
    const gx = Math.floor(x / cellSize);
    const gy = Math.floor(y / cellSize);
    if (gx < 0 || gx >= gridW || gy < 0 || gy >= gridH) return -1;
    return gy * gridW + gx;
  };

  // Seed point
  const sx = rng() * width;
  const sy = rng() * height;
  points.push([sx, sy]);
  active.push(0);
  const si = gridIndex(sx, sy);
  if (si >= 0) grid[si] = 0;

  while (active.length > 0) {
    const idx = Math.floor(rng() * active.length);
    const pi = active[idx];
    const [px, py] = points[pi];
    let found = false;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const angle = rng() * Math.PI * 2;
      const dist = minDist + rng() * minDist;
      const nx = px + Math.cos(angle) * dist;
      const ny = py + Math.sin(angle) * dist;

      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;

      const gi = gridIndex(nx, ny);
      if (gi < 0) continue;

      // Check nearby cells
      const gx = Math.floor(nx / cellSize);
      const gy = Math.floor(ny / cellSize);
      let ok = true;

      outer: for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const cx = gx + dx;
          const cy = gy + dy;
          if (cx < 0 || cx >= gridW || cy < 0 || cy >= gridH) continue;
          const ci = cy * gridW + cx;
          if (grid[ci] !== null) {
            const [ox, oy] = points[grid[ci]!];
            const d2 = (nx - ox) ** 2 + (ny - oy) ** 2;
            if (d2 < minDist * minDist) {
              ok = false;
              break outer;
            }
          }
        }
      }

      if (ok) {
        const ni = points.length;
        points.push([nx, ny]);
        active.push(ni);
        grid[gi] = ni;
        found = true;
        break;
      }
    }

    if (!found) {
      active.splice(idx, 1);
    }
  }

  return points;
}

// Compute Voronoi cells as polygons using half-plane intersection
export interface VoronoiCell {
  site: [number, number];
  polygon: [number, number][];
}

export function computeVoronoiCells(
  points: [number, number][],
  width: number,
  height: number
): VoronoiCell[] {
  const cells: VoronoiCell[] = [];

  for (let i = 0; i < points.length; i++) {
    const [sx, sy] = points[i];
    // Start with bounding box polygon
    let poly: [number, number][] = [
      [0, 0], [width, 0], [width, height], [0, height],
    ];

    for (let j = 0; j < points.length; j++) {
      if (i === j) continue;
      const [ox, oy] = points[j];
      // Perpendicular bisector: midpoint and normal
      const mx = (sx + ox) / 2;
      const my = (sy + oy) / 2;
      // Normal from i toward j
      const nx = ox - sx;
      const ny = oy - sy;
      // Clip polygon by half-plane: keep the side containing site i
      poly = clipPolygon(poly, mx, my, -nx, -ny);
      if (poly.length < 3) break;
    }

    cells.push({ site: [sx, sy], polygon: poly });
  }

  return cells;
}

// Clip polygon by half-plane (Sutherland-Hodgman for a single edge)
function clipPolygon(
  poly: [number, number][],
  px: number,
  py: number,
  nx: number,
  ny: number
): [number, number][] {
  if (poly.length < 3) return [];
  const out: [number, number][] = [];

  for (let i = 0; i < poly.length; i++) {
    const curr = poly[i];
    const next = poly[(i + 1) % poly.length];
    const dc = (curr[0] - px) * nx + (curr[1] - py) * ny;
    const dn = (next[0] - px) * nx + (next[1] - py) * ny;

    if (dc >= 0) {
      out.push(curr);
      if (dn < 0) {
        out.push(intersectEdge(curr, next, px, py, nx, ny));
      }
    } else if (dn >= 0) {
      out.push(intersectEdge(curr, next, px, py, nx, ny));
    }
  }

  return out;
}

function intersectEdge(
  a: [number, number],
  b: [number, number],
  px: number,
  py: number,
  nx: number,
  ny: number
): [number, number] {
  const da = (a[0] - px) * nx + (a[1] - py) * ny;
  const db = (b[0] - px) * nx + (b[1] - py) * ny;
  const t = da / (da - db);
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
}

// Polygon area (signed)
export function polygonArea(poly: [number, number][]): number {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    area += poly[i][0] * poly[j][1];
    area -= poly[j][0] * poly[i][1];
  }
  return area / 2;
}

// Polygon centroid
export function polygonCentroid(poly: [number, number][]): [number, number] {
  let cx = 0, cy = 0;
  for (const [x, y] of poly) { cx += x; cy += y; }
  return [cx / poly.length, cy / poly.length];
}

// SDF primitives
export function sdfCircle(x: number, y: number, cx: number, cy: number, r: number): number {
  return Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) - r;
}

export function sdfBox(
  x: number, y: number,
  cx: number, cy: number,
  hw: number, hh: number,
  cornerR = 0
): number {
  const dx = Math.abs(x - cx) - hw + cornerR;
  const dy = Math.abs(y - cy) - hh + cornerR;
  return Math.sqrt(Math.max(dx, 0) ** 2 + Math.max(dy, 0) ** 2) + Math.min(Math.max(dx, dy), 0) - cornerR;
}

export function sdfSmoothUnion(d1: number, d2: number, k: number): number {
  const h = Math.max(k - Math.abs(d1 - d2), 0) / k;
  return Math.min(d1, d2) - h * h * k * 0.25;
}

// Vector utilities
export function distance(x1: number, y1: number, x2: number, y2: number): number {
  return Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2);
}

export function normalize(x: number, y: number): [number, number] {
  const len = Math.sqrt(x * x + y * y) || 1;
  return [x / len, y / len];
}
