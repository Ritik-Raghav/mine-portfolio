// Small software renderer for the pixel scenes. No DOM, so it runs in Node and in the browser.

export type RGB = readonly [number, number, number];
export type Ramp = readonly RGB[];

export const hex = (s: string): RGB => {
  const n = parseInt(s.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** A ramp from dark to light, written as space separated hex colours. */
export const ramp = (s: string): Ramp => s.trim().split(/\s+/).map(hex);

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a: RGB, b: RGB, t: number): RGB => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
export const mixRamp = (r: Ramp, c: RGB, t: number): Ramp => r.map((k) => mix(k, c, t));

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export function noise(x: number, y: number, s = 0) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  return lerp(
    lerp(hash(xi, yi, s), hash(xi + 1, yi, s), u),
    lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), u),
    v,
  );
}

export function fbm(x: number, y: number, s = 0, oct = 4) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * noise(x, y, s + i * 17);
    norm += amp;
    x *= 2;
    y *= 2;
    amp *= 0.5;
  }
  return sum / norm;
}

export class Px {
  readonly w: number;
  readonly h: number;
  readonly d: Uint8ClampedArray<ArrayBuffer>;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.d = new Uint8ClampedArray(w * h * 4);
  }

  set(x: number, y: number, c: RGB, a = 1) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    const d = this.d;
    if (a >= 1) {
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = 255;
      return;
    }
    const under = d[i + 3] / 255;
    const out = a + under * (1 - a);
    if (out <= 0) return;
    for (let k = 0; k < 3; k++) d[i + k] = (c[k] * a + d[i + k] * under * (1 - a)) / out;
    d[i + 3] = out * 255;
  }

  /** Pick a ramp step for brightness t, with ordered dithering between steps. */
  shade(x: number, y: number, r: Ramp, t: number, dither = 1) {
    const f = clamp(t) * (r.length - 1);
    const i = Math.floor(f);
    const up = f - i > 0.5 + (bayer(x | 0, y | 0) - 0.5) * dither;
    this.set(x, y, r[Math.min(r.length - 1, up ? i + 1 : i)]);
  }

  rect(x: number, y: number, w: number, h: number, c: RGB, a = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a);
  }

  line(x0: number, y0: number, x1: number, y1: number, c: RGB) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++)
      this.set(Math.round(lerp(x0, x1, i / n)), Math.round(lerp(y0, y1, i / n)), c);
  }

  /** Sprite from text rows; '.' is transparent. */
  sprite(x: number, y: number, rows: string[], key: Record<string, RGB>, flip = false) {
    rows.forEach((row, j) => {
      const w = row.length;
      for (let i = 0; i < w; i++) {
        const c = key[row[i]];
        if (c) this.set(x + (flip ? w - 1 - i : i), y + j, c);
      }
    });
  }
}

/** Round shrub or tree crown, lit from the top left. */
export function bush(p: Px, cx: number, cy: number, r: number, rp: Ramp, seed: number, squash = 1.15) {
  const R = Math.ceil(r + 1);
  for (let dy = -R; dy <= R; dy++)
    for (let dx = -R; dx <= R; dx++) {
      const e = noise((cx + dx) / 1.6, (cy + dy) / 1.6, seed);
      const d = (dx * dx + dy * dy * squash * squash) / (r * r);
      if (d > 0.72 + e * 0.5) continue;
      const l = 0.5 - (dy / r) * 0.42 - (dx / r) * 0.2 + (e - 0.5) * 0.55;
      p.shade(cx + dx, cy + dy, rp, l, 0.8);
    }
}

/** Flat-bottomed cumulus built from overlapping puffs. */
export function cloud(p: Px, cx: number, cy: number, w: number, h: number, rp: Ramp, seed: number) {
  const r = rng(seed);
  const puffs = Array.from({ length: Math.max(5, Math.round(w / 9)) }, (_, i, ) => {
    const t = (i + 0.5) / Math.max(5, Math.round(w / 9));
    const env = Math.sin(t * Math.PI) ** 0.7;
    return {
      x: cx - w / 2 + t * w + (r() - 0.5) * 6,
      y: cy - env * h * (0.25 + r() * 0.4),
      r: (0.28 + r() * 0.3) * h * (0.5 + env * 0.8),
    };
  });
  for (let y = Math.floor(cy - h * 1.5); y <= cy; y++)
    for (let x = Math.floor(cx - w * 0.7); x <= cx + w * 0.7; x++) {
      let best = -1;
      let light = 0;
      for (const q of puffs) {
        const dx = (x - q.x) / q.r;
        const dy = (y - q.y) / q.r;
        const d = 1 - dx * dx - dy * dy + (noise(x / 2.5, y / 2.5, seed) - 0.5) * 0.35;
        if (d > best) {
          best = d;
          light = 0.62 - dy * 0.42 - dx * 0.16;
        }
      }
      const base = cy - 1.5 - noise(x / 7, 3, seed) * 3;
      if (best < 0 || y > base) continue;
      const under = clamp((base - y) / (h * 0.55));
      p.shade(x, y, rp, light * 0.62 + under * 0.42 + (noise(x / 3, y / 3, seed + 5) - 0.5) * 0.18, 0.7);
    }
}
