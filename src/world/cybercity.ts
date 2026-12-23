import { LIGHT, moon, type Light, type Time } from "./light.ts";
import {
  Px, bush, clamp, cloud, fbm, hex, mix, mixRamp, noise, ramp, rng, smooth,
  type RGB,
} from "./pixel.ts";

const GLASS = {
  blue: ramp("#1f4f7a #2f6d9c #4a8fbd #74b2d6 #a9d5e8 #dff1f3"),
  teal: ramp("#1b5563 #2a7683 #47989f #74bcbc #a9dbd4 #e2f4ea"),
  steel: ramp("#3f5468 #587188 #7a94a8 #a2b8c5 #c9d8dd #eef3ef"),
};
const NIGHT_GLASS = ramp("#0b1430 #101c40 #172751 #213462 #2f4675 #48608f");
const CONCRETE = ramp("#8b8378 #a9a093 #c6bdae #dfd7c8 #f3eee2");
const LAMPS = [hex("#ffd98a"), hex("#fff0c4"), hex("#ffc163"), hex("#cfe9f5")];

type Scene = {
  p: Px; W: number; H: number; ground: number; time: Time; L: Light; night: boolean;
  land: (c: RGB) => RGB;
  beacons: [number, number][];
};

/** Something that crosses the scene and wraps round. x is where it starts, v is pixels a second. */
export type Mover = { px: Px; x: number; y: number; v: number };

/** The city in depth order, so the clouds, traffic and metro can move between the still parts. */
export type City = {
  W: number; H: number;
  sky: Px; clouds: Mover[]; towers: Px; road: Px; cars: Mover[]; track: Px; train: Mover; front: Px;
  beacons: [number, number][];
};

export function cybercity(W: number, H: number, time: Time): City {
  const L = LIGHT[time];
  const night = time === "night";
  const land = (c: RGB): RGB => {
    const k = mix(c, L.tint, L.amount * 0.9);
    const g = night ? 0.56 : L.gain;
    return [k[0] * g, k[1] * g, k[2] * g];
  };
  const base = { W, H, ground: Math.round(H * 0.735), time, L, night, land, beacons: [] as [number, number][] };
  const layer = (draw: (s: Scene) => void) => {
    const p = new Px(W, H);
    draw({ ...base, p });
    return p;
  };
  return {
    W, H,
    sky: layer(heavens),
    clouds: clouds({ ...base, p: new Px(1, 1) }),
    towers: layer((s) => {
      distant(s);
      towers(s);
    }),
    road: layer(street),
    cars: traffic({ ...base, p: new Px(1, 1) }),
    track: layer(viaduct),
    train: train({ ...base, p: new Px(1, 1) }),
    front: layer(plaza),
    beacons: base.beacons,
  };
}

export function place(m: Mover, W: number, t: number, gap = 0) {
  const span = W + m.px.w + gap;
  return ((((m.x + m.px.w + m.v * t) % span) + span) % span) - m.px.w;
}

function heavens({ p, W, H, ground, L, night }: Scene) {
  for (let y = 0; y < ground + 4; y++)
    for (let x = 0; x < W; x++) {
      p.shade(x, y, L.sky, (y / ground) ** 1.15 + (noise(x / 60, y / 9, 2) - 0.5) * 0.03, 0.42);
      // at night the city throws a warm glow up into the haze
      const glow = night ? smooth(ground * 0.45, ground, y) * 0.42 : 0;
      if (glow) p.set(x, y, hex("#b0705f"), glow * (0.55 + (noise(x / 2, y / 2, 3) > 0.5 ? 0.12 : 0)));
    }
  if (!night) return;
  const r = rng(9);
  for (let i = 0; i < W * 0.36; i++) p.set(r() * W, r() ** 1.6 * H * 0.46, mix(hex("#7f90c4"), hex("#fdf6d8"), r()), 0.4 + r() * 0.6);
  moon(p, Math.round(W * 0.835), Math.round(H * 0.16), 10);
}

function clouds({ W, H, L }: Scene): Mover[] {
  const make = (u: number, v: number, w: number, h: number, seed: number, speed: number): Mover => {
    const px = new Px(Math.round(w * 1.5), Math.round(h * 2.2));
    cloud(px, px.w / 2, px.h - 2, w, h, L.cloud, seed);
    return { px, x: W * u - px.w / 2, y: Math.round(H * v - px.h), v: speed };
  };
  return [make(0.29, 0.11, 46, 11, 31, 1.5), make(0.86, 0.2, 62, 14, 37, 2.1), make(0.1, 0.24, 40, 8, 41, 1.7)];
}

/** Back to front; the tallest stand at the edges and leave the sky open for the name. */
function towers(S: Scene) {
  slab(S, { x: 118, w: 27, top: 141, glass: "steel", bands: 5 });
  slab(S, { x: 309, w: 25, top: 146, glass: "teal", bands: 4 });
  slab(S, { x: 146, w: 31, top: 163, glass: "blue", bands: 4, stone: true });
  slab(S, { x: 281, w: 30, top: 168, glass: "steel", bands: 5, stone: true });
  gateway(S, 229, 152);
  slab(S, { x: 83, w: 42, top: 110, glass: "teal", bands: 4, round: true, crown: 5 });
  slab(S, { x: 332, w: 44, top: 116, glass: "blue", bands: 5, round: true, crown: 4 });
  slab(S, { x: 45, w: 43, top: 81, glass: "steel", bands: 5, stone: true, crown: 3 });
  slab(S, { x: 373, w: 45, top: 88, glass: "teal", bands: 4, slant: 15 });
  slab(S, { x: -12, w: 64, top: 52, glass: "blue", bands: 5, round: true, slant: -13 });
  slab(S, { x: 415, w: 72, top: 60, glass: "steel", bands: 5, round: true, slant: 12 });
}

/** Hazy blocks behind everything, down towards Udyog Vihar. */
function distant({ p, W, ground, L, night, land }: Scene) {
  const r = rng(31);
  for (let row = 0; row < 2; row++)
    for (let x = -6; x < W; ) {
      const w = 8 + Math.round(r() * 13);
      const h = Math.round((row ? 24 : 40) + r() * 20);
      const c = mix(land(hex(row ? "#7f9fb5" : "#8fb0c4")), night ? hex("#5a4d74") : L.haze, row ? 0.42 : 0.6);
      p.rect(x, ground - h, w, h, c);
      p.rect(x + w - 2, ground - h, 2, h, mix(c, land(hex("#22384f")), 0.25));
      for (let y = ground - h + 3; y < ground; y += 3)
        for (let i = x + 1; i < x + w - 2; i += 2) {
          if (noise(i * 2.3, y * 1.9, 5) < L.lit * 0.42) p.set(i, y, LAMPS[0], 0.75);
          else p.set(i, y, land(hex("#3e566c")), 0.2);
        }
      x += w + Math.round(r() * 3);
    }
}

type Slab = {
  x: number; w: number; top: number; glass: keyof typeof GLASS;
  /** Pixels per floor. */
  bands: number;
  round?: boolean; stone?: boolean; slant?: number; crown?: number;
};

function slab(S: Scene, o: Slab) {
  const { p, W, ground, L, night, land } = S;
  const kx = W / 480;
  const seed = o.x * 3 + 40;
  const glass = night ? NIGHT_GLASS : mixRamp(GLASS[o.glass].map(land), L.sky[4], 0.08);
  const stone = CONCRETE.map(land);
  const x0 = Math.round(o.x * kx);
  const w = Math.round(o.w * kx);
  for (let i = 0; i < w; i++) {
    const u = i / (w - 1);
    const rise = o.slant ? (o.slant > 0 ? 1 - u : u) ** 1.6 * Math.abs(o.slant) : 0;
    const top = Math.round(o.top + rise);
    for (let y = top; y < ground + 2; y++) {
      const x = x0 + i;
      const f = y - o.top;
      const floor = Math.floor(f / o.bands);
      const inBand = ((f % o.bands) + o.bands) % o.bands;
      const turn = o.round ? Math.cos((u - 0.3) * 2.3) * 0.34 : u < 0.68 ? 0.16 : -0.2;
      const reflect = (fbm((x + y * 0.5) / 15, y / 21, seed) - 0.5) * 0.7;
      const glint = ((i + f * 0.42) % 37) / 37 < 0.11 ? 0.24 : 0;
      let t = (night ? 0.44 : 0.34) + turn + reflect + glint - (f / (ground - o.top)) * 0.16;
      if (o.stone && (i % 7 < 2 || inBand === 0)) {
        p.shade(x, y, stone, 0.66 + turn * 0.9 - (inBand === 0 ? 0 : 0.08), 0.7);
        continue;
      }
      if (inBand === 0) {
        p.set(x, y, mix(stone[3], glass[4], night ? 0.55 : 0.3), night ? 0.5 : 0.55 + turn * 0.7);
        if (night) p.shade(x, y, glass, 0.52 + turn * 0.6, 0.6);
        continue;
      }
      if (i % 5 === 0) t -= 0.09;
      p.shade(x, y, glass, t, 0.85);
      if (L.lit > 0 && f > o.bands) {
        // offices light up by the bay, and some floors stay on all the way across
        const bay = Math.floor(i / 5);
        const wholeFloor = noise(floor * 5.7, seed, 8) > 0.72 ? 0.42 : 0;
        const on = noise(bay * 3.3, floor * 4.1, seed + 1) < L.lit * 0.42 + wholeFloor * L.lit;
        if (on && i % 5 !== 0 && inBand > 0 && inBand < o.bands - (o.bands > 4 ? 1 : 0))
          p.set(x, y, LAMPS[Math.floor(noise(bay * 7.1, floor * 2.7, seed + 2) ** 1.5 * 3.99)], night ? 0.92 : 0.78);
      }
    }
    if (o.crown) for (let j = 1; j <= o.crown; j++) if (i > 3 && i < w - 4) p.shade(x0 + i, top - j, stone, 0.55 + (u < 0.5 ? 0.14 : -0.12));
    p.set(x0 + i, top, night ? hex("#7fa3cf") : stone[4]);
  }
  if (night) {
    p.rect(x0 + Math.round(w * 0.5), o.top - (o.crown ?? 0) - 6, 1, 6, NIGHT_GLASS[3]);
    S.beacons.push([x0 + Math.round(w * 0.5), o.top - (o.crown ?? 0) - 7]);
  }
}

/** The Gateway Tower: a glass ship with a tall fin at its prow. */
function gateway(S: Scene, cxIn: number, top: number) {
  const { p, W, ground, L, night, land } = S;
  const cx = Math.round(cxIn * (W / 480)) + 10;
  const glass = night ? NIGHT_GLASS : mixRamp(GLASS.blue.map(land), L.sky[4], 0.05);
  const white = night ? hex("#cfe2ff") : land(hex("#f6f3ea"));
  for (let y = top; y < ground + 2; y++) {
    const v = (y - top) / (ground - top);
    const left = Math.round(29 * Math.sin(Math.min(1, 0.36 + v * 0.95) * Math.PI * 0.5) * (1 - 0.13 * v * v));
    const right = Math.round(21 * Math.sin(Math.min(1, 0.26 + v * 1.05) * Math.PI * 0.5) * (1 - 0.1 * v * v));
    for (let i = -left; i <= right; i++) {
      const roof = top + (i < 0 ? (-i / 29) ** 1.7 * 26 : (i / 21) ** 1.5 * 34);
      if (y < roof) continue;
      const side = i < 0 ? 0.66 + (i / left) * 0.3 : 0.4 - (i / right) * 0.26;
      const curve = Math.round(Math.abs(i) * (i < 0 ? 0.13 : 0.2));
      const f = y - top + curve;
      const reflect = (fbm((cx + i + y * 0.4) / 12, y / 17, 77) - 0.5) * 0.5;
      if (f % 5 === 0) p.set(cx + i, y, mix(white, glass[3], i < 0 ? 0.12 : 0.45), night ? 0.55 : 0.9);
      else {
        p.shade(cx + i, y, glass, side + reflect, 0.85);
        const bay = Math.floor((i + 60) / 4);
        if (L.lit > 0 && noise(bay * 3.9, Math.floor(f / 5) * 5.3, 78) < L.lit * 0.5 && (i + 60) % 4 && y > roof + 3)
          p.set(cx + i, y, LAMPS[Math.floor(noise(bay, f / 5, 79) * 2.6)], night ? 0.9 : 0.75);
      }
      if (y < roof + 1) p.set(cx + i, y, white);
    }
  }
  p.rect(cx - 1, top - 13, 3, ground - top + 13, white);
  p.rect(cx + 1, top - 13, 1, ground - top + 13, mix(white, glass[1], 0.4));
  if (night) {
    S.beacons.push([cx, top - 15]);
    for (let y = top; y < ground; y++) if (y % 2) p.set(cx - 2, y, hex("#8fc4ff"), 0.4);
  }
}

/** Expressway with traffic, hedges and the row of trees along it. */
function street(S: Scene) {
  const { p, W, ground, land } = S;
  const r = rng(17);
  const leaf = ramp("#1f4527 #2f6130 #48803a #6da046 #9bc05b").map(land);
  p.rect(0, ground - 1, W, 4, leaf[1]);
  for (let x = -3; x < W + 4; x += 4) bush(p, x + r() * 3, ground - 2 - r() * 3, 3.4 + r() * 3.2, leaf, x + 7);
  for (let x = -3; x < W + 4; x += 5) bush(p, x + r() * 3, ground + 1, 3 + r() * 1.4, leaf, x + 90);
  const road = ramp("#474c57 #565c68 #666d79").map(land);
  const y0 = ground + 2;
  for (let y = y0; y < y0 + 17; y++) for (let x = 0; x < W; x++) p.shade(x, y, road, 0.5 + (noise(x / 1.4, y, 3) - 0.5) * 0.7);
  p.rect(0, y0, W, 1, land(hex("#cfc8ba")));
  for (let x = 0; x < W; x += 14) {
    p.rect(x, y0 + 4, 7, 1, land(hex("#d9d6c8")), 0.8);
    p.rect(x + 5, y0 + 12, 8, 1, land(hex("#d9d6c8")), 0.8);
  }
  p.rect(0, y0 + 7, W, 2, land(hex("#b9b2a3")));
  p.rect(0, y0 + 9, W, 1, land(hex("#7d776c")));
}

function traffic(S: Scene): Mover[] {
  const { W, ground, night, land, time } = S;
  const paints = ["#f4f2ec", "#c9ced4", "#c93a2e", "#2f5c9a", "#e9b522", "#50565f"].map((c) => land(hex(c)));
  const car = (dir: number, k: number) => {
    const p = new Px(48, 8);
    const c = paints[k % paints.length];
    const auto = k % 7 === 4; // green and yellow auto-rickshaw
    const w = auto ? 8 : 13;
    const x = dir > 0 ? 21 : 14;
    const y = 4;
    if (night) {
      const beam = dir > 0 ? x + w : x - 13;
      for (let i = 0; i < 13; i++) p.rect(beam + i, y + 1, 1, 2, hex("#ffe9ad"), (dir > 0 ? 1 - i / 13 : i / 13) * 0.5);
      for (let i = 0; i < 20; i++) p.set(dir > 0 ? x - i : x + w + i, y + 2, hex("#ff4a36"), (1 - i / 20) * 0.75);
    }
    p.rect(x + 2, y - 3, w - 5, 3, auto ? land(hex("#efc02a")) : mix(c, land(hex("#1d2733")), 0.12));
    p.rect(x + 3, y - 2, w - 7, 2, night ? hex("#31415e") : land(hex("#38546b")));
    p.rect(x, y, w, 3, auto ? land(hex("#2f8f4a")) : c);
    p.rect(x + 2, y + 3, 2, 1, hex("#16181d"));
    p.rect(x + w - 4, y + 3, 2, 1, hex("#16181d"));
    p.set(dir > 0 ? x + w - 1 : x, y + 1, night ? hex("#fff8d8") : hex("#fff2c0"));
    p.set(dir > 0 ? x : x + w - 1, y + 1, hex("#e2382a"));
    return p;
  };
  const r = rng(17);
  const gap = time === "sunset" ? 34 : time === "night" ? 50 : 42; // rush hour is at sunset
  const lane = (dir: number, y: number, speed: number, seed: number) =>
    Array.from({ length: Math.floor((W + 48) / gap) }, (_, i): Mover => ({
      px: car(dir, i * 5 + seed),
      x: i * gap + r() * (gap - 24),
      y,
      v: dir * speed,
    }));
  return [...lane(-1, ground, 11, 1), ...lane(1, ground + 9, 14, 2)];
}

/** The Rapid Metro viaduct over the road. */
function viaduct({ p, W, ground, land }: Scene) {
  const y = ground - 25;
  const c = CONCRETE.map(land);
  for (let x = 30; x < W; x += 70) {
    for (let j = 0; j < 38; j++) for (let i = 0; i < 6; i++) p.shade(x + i, y + 9 + j, c, 0.72 - i * 0.12);
    for (let j = 0; j < 4; j++) for (let i = -8 + j * 2; i < 14 - j * 2; i++) p.shade(x + i, y + 6 + j, c, 0.6 - (i + 8) / 50);
  }
  p.rect(0, y, W, 1, c[4]);
  p.rect(0, y + 1, W, 3, c[2]);
  p.rect(0, y + 4, W, 2, c[1]);
  p.rect(0, y + 6, W, 1, c[0]);
  for (let x = 9; x < W; x += 35) p.rect(x, y + 1, 1, 5, c[0]);
}

function train({ W, ground, L, night, land }: Scene): Mover {
  const p = new Px(130, 14);
  const y = 12;
  const steel = ramp("#8d9aa5 #b4c0c8 #d5dde1 #f1f4f3").map((k) => (night ? mix(land(k), k, 0.25) : land(k)));
  const lit = L.lit > 0.4;
  for (let k = 0; k < 3; k++) {
    const x = k * 43;
    const nose = k === 0 ? -1 : k === 2 ? 1 : 0;
    for (let j = 0; j < 12; j++) {
      const cut = nose ? Math.max(0, 4 - Math.floor(j / 2)) : 0;
      for (let i = nose < 0 ? cut : 0; i < 42 - (nose > 0 ? cut : 0); i++) p.shade(x + i, y - 12 + j, steel, 0.95 - j * 0.075, 0.5);
    }
    p.rect(x + (nose < 0 ? 1 : 0), y - 4, 42 - (nose ? 1 : 0), 2, night ? hex("#2fb5b5") : land(hex("#1b8f92")));
    for (let i = 0; i < 5; i++) {
      const wx = x + 5 + i * 7;
      p.rect(wx, y - 10, 5, 5, lit ? hex("#ffe6a6") : land(hex("#2b4356")));
      if (!lit) p.rect(wx, y - 10, 2, 1, land(hex("#7fa8bf")));
      else if (i % 2) p.rect(wx + 1, y - 8, 2, 3, hex("#6b5a48"));
    }
    if (k < 2) p.rect(x + 42, y - 9, 1, 8, hex("#2b3440"));
  }
  p.rect(1, y - 5, 2, 1, hex("#fff6cc"));
  p.rect(125, y - 5, 2, 1, hex("#e2382a"));
  if (night) for (let i = 0; i < 128; i++) p.set(i, y + 1, hex("#ffe6a6"), 0.35);
  return { px: p, x: W * 0.55, y: ground - 37, v: -30 };
}

/** Paved walk with lawns, hedges and lamps. The character walks here. */
function plaza(S: Scene) {
  const { p, W, H, ground, night, land } = S;
  const start = ground + 19;
  const cx = W / 2;
  const grass = ramp("#3f6b27 #54822b #6d9a31 #88b038 #a3c344").map(land);
  const stone = ramp(night ? "#7f8cb4 #98a3c4 #b1bad2 #c8cede #dfe2ea" : "#9a8d80 #b5a797 #cdbfae #e0d4c3 #f0e7d8").map(land);
  const lamps = [0.13, 0.32, 0.68, 0.87].map((u) => Math.round(W * u));
  const pool = (x: number, y: number) => {
    if (!night) return 0;
    let g = 0;
    for (const l of lamps) g += Math.exp(-(((x - l) / 42) ** 2) - ((y - start - 13) / 21) ** 2);
    return clamp(g);
  };
  for (let y = start; y < H; y++) {
    const v = (y - start) / (H - start);
    for (let x = 0; x < W; x++) {
      const g = pool(x, y);
      const near = v < 0.17 || v > 0.86 + (fbm(x / 30, 2, 5) - 0.5) * 0.06;
      if (near) {
        p.shade(x, y, grass, 0.52 + (noise(x / 1.1, y / 1.8, 6) - 0.5) * 0.7 + (fbm(x / 20, y / 6, 7) - 0.5) * 0.5, 0.9);
      } else {
        const depth = 1 / (0.45 + v);
        const row = Math.floor(depth * 9);
        const tx = ((x - cx) * depth) / 26 + (row % 2) * 0.5;
        const joint = ((tx % 1) + 1) % 1 < 0.045 || (depth * 9) % 1 < 0.13;
        p.shade(x, y, stone, 0.56 + (noise(Math.floor(tx) + 90, row, 8) - 0.5) * 0.36 - (joint ? 0.26 : 0), 0.7);
      }
      if (g > 0.05) p.set(x, y, hex("#ffc873"), g * 0.42);
    }
  }
  p.rect(0, start, W, 1, stone[4]);
  const leaf = ramp("#1f4527 #2f6130 #48803a #6da046 #9bc05b").map(land);
  const r = rng(5);
  for (const [a, b] of [[0, 0.23], [0.77, 1]])
    for (let x = a * W; x < b * W; x += 5) bush(p, Math.round(x), start + 3, 4.2 + r() * 1.5, leaf, x | 0);
  // flower beds along the front
  const petals = ["#f3c61f", "#e8564a", "#fff3dc", "#f08a24"].map((c) => land(hex(c)));
  for (let i = 0; i < 420; i++) {
    const x = Math.round(r() * W);
    const y = Math.round(H - 1 - r() ** 1.6 * 8);
    if (Math.abs(x - cx) < W * 0.2 && r() < 0.8) continue;
    const c = petals[Math.floor(fbm(x / 26, 3, 12) * 6) % 4];
    p.set(x, y, c);
    p.set(x + 1, y, c);
    p.set(x, y - 1, c);
  }
  const post = land(hex("#2c3440"));
  for (const x of lamps) {
    p.rect(x, start - 25, 2, 32, post);
    p.rect(x - 3, start - 26, 8, 2, post);
    p.rect(x - 3, start - 24, 2, 3, night ? hex("#fff3c4") : land(hex("#f3ecd8")));
    p.rect(x + 3, start - 24, 2, 3, night ? hex("#fff3c4") : land(hex("#f3ecd8")));
    p.rect(x - 1, start + 6, 4, 2, post);
    if (night)
      for (let j = -9; j <= 9; j++) for (let i = -11; i <= 11; i++) {
        const d = Math.hypot(i / 11, j / 9);
        if (d < 1) p.set(x + 1 + i, start - 22 + j, hex("#ffd27d"), (1 - d) * 0.42);
      }
  }
  palms(S, start);
}

function palms({ p, W, land }: Scene, start: number) {
  const leaf = ramp("#24502b #35703a #569348 #86b858").map(land);
  const bark = ramp("#5c4633 #7c6047 #9d7d5e").map(land);
  for (const [u, h, k] of [[0.045, 45, 1], [0.225, 34, 2], [0.775, 35, 3], [0.955, 47, 4]] as const) {
    const x = Math.round(W * u);
    for (let j = 0; j < h; j++) {
      const bend = Math.round(Math.sin((j / h) * 1.4) * (k % 2 ? 2 : -2));
      for (let i = 0; i < 3; i++) p.shade(x + i + bend, start + 5 - j, bark, 0.8 - i * 0.3 - (j % 4 === 0 ? 0.3 : 0));
    }
    const tx = x + 1 + (k % 2 ? 2 : -2);
    const ty = start + 5 - h;
    for (let a = 0; a < 9; a++) {
      const ang = -Math.PI * (0.02 + (a / 8) * 0.96);
      const len = 12 + noise(a, k, 4) * 5;
      for (let s = 0; s < len; s++) {
        const q = s / len;
        const fx = tx + Math.cos(ang) * s;
        const fy = ty + Math.sin(ang) * s * 0.75 + q * q * 11;
        const thick = Math.sin(q * Math.PI) * 2.2;
        for (let j = 0; j <= thick; j++) p.shade(fx, fy + j, leaf, 0.86 - j * 0.24 - q * 0.2 + (Math.cos(ang) < 0 ? 0.1 : -0.08));
      }
    }
  }
}
