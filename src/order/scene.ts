import { LIGHT, type Time } from "../world/light.ts";
import { Px, clamp, hex, lerp, mix, noise, ramp, type RGB } from "../world/pixel.ts";

export type Phase = "idle" | "checkout" | "stock" | "payment" | "shipping" | "done";
export type OrderEvent = Exclude<Phase, "idle"> | "double click" | "webhook" | "webhook again";
export const STOPS: { phase: Exclude<Phase, "idle" | "done">; name: string; x: number }[] = [
  { phase: "checkout", name: "checkout", x: 46 },
  { phase: "stock", name: "stock", x: 138 },
  { phase: "payment", name: "payment", x: 230 },
  { phase: "shipping", name: "shipping", x: 322 },
];
export const SCENE = { w: 380, h: 112 };

const BELT = 88;
const INK = hex("#1d2733");
const WALL = {
  sand: ramp("#b98d5e #d6ab77 #efcd9c"),
  teal: ramp("#176b70 #21898c #3fb0ad"),
  blue: ramp("#2f5c8d #4179b0 #6aa3d3"),
  red: ramp("#9c3a2c #c5513b #e47a58"),
};

/** The order line: four small buildings over a conveyor. Everything is drawn in code, frame by frame. */
export class OrderScene {
  readonly px = new Px(SCENE.w, SCENE.h);
  phase: Phase = "idle";
  x = -14;
  private back!: Uint8ClampedArray;
  private hold = 0;
  private roll = 0;
  private letters: { t: number; dup: boolean }[] = [];
  private bump = 0;
  private truck = 0;
  paid = false;

  private tell: (e: OrderEvent) => void;

  constructor(time: Time, tell: (e: OrderEvent) => void) {
    this.tell = tell;
    this.setTime(time);
  }

  setTime(time: Time) {
    this.backdrop(time);
    this.back = this.px.d.slice();
  }

  get busy() {
    return this.phase !== "idle" && this.phase !== "done";
  }

  /** Buying again while an order is on the line changes nothing: checkout is idempotent. */
  buy() {
    if (this.busy) {
      this.tell("double click");
      return;
    }
    this.x = -14;
    this.paid = false;
    this.truck = 0;
    this.go("checkout");
  }

  /** The payment provider retries webhooks, so the same one can arrive again. */
  duplicate() {
    if (this.paid) this.letters.push({ t: 0, dup: true });
  }

  private go(p: Exclude<Phase, "idle">) {
    this.phase = p;
    this.hold = 0;
    this.tell(p);
  }

  step(dt: number) {
    const i = STOPS.findIndex((s) => s.phase === this.phase);
    if (i >= 0) {
      const goal = STOPS[i].x;
      if (this.x < goal) {
        this.x = Math.min(goal, this.x + dt * 62);
        this.roll += dt * 62;
      } else {
        if (this.phase === "payment" && this.hold === 0) this.letters.push({ t: 0, dup: false });
        this.hold += dt;
        if (this.phase === "payment" ? this.paid && this.hold > 1.7 : this.hold > 0.9) {
          if (i < STOPS.length - 1) this.go(STOPS[i + 1].phase);
          else this.go("done");
        }
      }
    }
    if (this.phase === "done") this.truck = Math.min(1, this.truck + dt * 0.55);
    this.bump = Math.max(0, this.bump - dt * 3);
    this.letters = this.letters.filter((l) => {
      const before = l.t;
      l.t += dt * 1.15;
      if (before < 1 && l.t >= 1) {
        this.bump = 1;
        if (!l.dup) this.paid = true;
        this.tell(l.dup ? "webhook again" : "webhook");
      }
      return l.dup ? l.t < 1.9 : l.t < 1;
    });
  }

  draw() {
    const p = this.px;
    p.d.set(this.back);
    for (let x = 0; x < SCENE.w; x++) {
      const k = (((x - Math.floor(this.roll)) % 8) + 8) % 8;
      p.set(x, BELT + 2, k < 2 ? hex("#6d7a86") : hex("#424d59"));
      p.set(x, BELT + 3, k < 2 ? hex("#5c6874") : hex("#38424d"));
    }
    for (const s of STOPS) {
      const passed = this.x > s.x || this.phase === "done" || (this.phase === s.phase && this.hold > 0.35 && (s.phase !== "payment" || this.paid));
      p.rect(s.x + 22, 57, 6, 6, INK);
      p.rect(s.x + 23, 58, 4, 4, passed ? hex("#7ed04b") : hex("#5b6671"));
    }
    if (this.phase !== "idle" && !(this.phase === "done" && this.truck > 0.12)) this.parcel(Math.round(this.x), BELT);
    this.van(366 + Math.round(this.truck ** 2 * 60));
    for (const l of this.letters) this.letter(l);
    if (this.bump > 0) {
      const o = Math.round((1 - this.bump) * 6);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.rect(230 + a * (8 + o), 45 + b * (6 + o), 2, 2, hex("#ffe37a"), this.bump);
    }
  }

  private letter(l: { t: number; dup: boolean }) {
    let x: number;
    let y: number;
    if (l.t < 1) {
      x = lerp(292, 230, l.t);
      y = lerp(-8, 44, l.t) - Math.sin(l.t * Math.PI) * 10;
    } else {
      const k = l.t - 1;
      x = 230 - k * 46;
      y = 44 - Math.sin(clamp(k * 1.5) * Math.PI) * 24 + k * k * 70;
    }
    const c = l.dup ? hex("#f0a08c") : hex("#fffaf0");
    x = Math.round(x) - 6;
    y = Math.round(y) - 4;
    this.px.rect(x - 1, y - 1, 14, 10, INK);
    this.px.rect(x, y, 12, 8, c);
    this.px.line(x, y, x + 6, y + 4, INK);
    this.px.line(x + 11, y, x + 6, y + 4, INK);
  }

  private parcel(x: number, y: number) {
    const p = this.px;
    const c = ramp("#8f5e33 #b77e47 #d49d62 #ecc08a");
    p.rect(x - 8, y - 13, 16, 14, INK);
    for (let j = 0; j < 12; j++) for (let i = 0; i < 14; i++) p.shade(x - 7 + i, y - 12 + j, c, 0.72 - i * 0.03 - j * 0.02);
    p.rect(x - 1, y - 12, 3, 12, hex("#f3d9a8"));
    p.rect(x - 7, y - 12, 14, 1, c[3]);
    if (this.phase === "shipping" || this.phase === "done") p.rect(x + 2, y - 6, 4, 4, hex("#ffffff"));
    if (this.paid) p.rect(x - 6, y - 5, 3, 3, hex("#4fa02c"));
  }

  private van(x: number) {
    const p = this.px;
    const y = BELT + 13;
    const c = WALL.red;
    p.rect(x - 1, y - 23, 22, 21, INK);
    p.rect(x, y - 22, 20, 18, c[1]);
    p.rect(x, y - 22, 20, 2, c[2]);
    p.rect(x + 3, y - 16, 12, 2, hex("#fff3dc"));
    p.rect(x + 3, y - 4, 6, 6, INK);
    p.rect(x + 5, y - 2, 2, 2, hex("#aeb8c0"));
  }

  private backdrop(time: Time) {
    const p = this.px;
    const L = LIGHT[time];
    const sky = L.sky.slice(1);
    for (let y = 0; y < SCENE.h; y++) for (let x = 0; x < SCENE.w; x++) p.shade(x, y, sky, y / 92, 0.5);
    if (time === "night") for (let i = 0; i < 70; i++) p.set(noise(i, 1, 2) * SCENE.w, noise(i, 5, 3) * 40, hex("#fdf6d8"), 0.35 + noise(i, 9, 4) * 0.5);
    const grass = ramp("#5c8f2f #74a838 #93c04a #b3d463").map((c) => {
      const k = mix(c, L.tint, L.amount);
      return [k[0] * L.gain, k[1] * L.gain, k[2] * L.gain] as const;
    });
    for (let y = BELT + 8; y < SCENE.h; y++) for (let x = 0; x < SCENE.w; x++) p.shade(x, y, grass, 0.55 + (noise(x / 2, y / 1.4, 4) - 0.5) * 0.9);
    p.rect(0, BELT + 1, SCENE.w, 1, INK);
    p.rect(0, BELT + 2, SCENE.w, 2, hex("#424d59"));
    p.rect(0, BELT + 4, SCENE.w, 1, INK);
    for (let x = 6; x < SCENE.w; x += 23) p.rect(x, BELT + 5, 3, 6, INK);
    this.building(46, WALL.sand, "shop");
    this.building(138, WALL.teal, "shelf");
    this.building(230, WALL.blue, "bank");
    this.building(322, WALL.red, "depot");
  }

  private building(cx: number, c: readonly RGB[], kind: "shop" | "shelf" | "bank" | "depot") {
    const p = this.px;
    const w = 62;
    const x = cx - w / 2;
    const top = 28;
    p.rect(x - 1, top - 1, w + 2, BELT - top + 2, INK);
    for (let y = top; y < BELT + 1; y++) for (let i = 0; i < w; i++) p.shade(x + i, y, c, 0.62 - (i / w) * 0.35 + (noise((x + i) / 3, y / 2, 3) - 0.5) * 0.3, 0.8);
    // opening the parcel passes through
    p.rect(x + 8, BELT - 24, w - 16, 25, INK);
    p.rect(x + 10, BELT - 22, w - 20, 23, mix(c[0], INK, 0.62));
    const cream = hex("#fff3dc");
    if (kind === "shop") {
      for (let i = 0; i < w + 6; i++) p.rect(x - 3 + i, top + 12, 1, 8 + (Math.floor(i / 6) % 2), Math.floor(i / 6) % 2 ? cream : hex("#d8432f"));
      p.rect(x - 3, top + 11, w + 6, 1, INK);
    } else if (kind === "shelf") {
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < 6; i++) p.rect(x + 8 + i * 8, top + 7 + row * 11, 6, 6, [hex("#f3c61f"), cream, hex("#e47a58")][(i + row) % 3]);
        p.rect(x + 6, top + 13 + row * 11, w - 12, 1, INK);
      }
    } else if (kind === "bank") {
      for (let j = 0; j < 9; j++) p.rect(cx - j * 3.4, top - 9 + j, j * 6.8 + 1, 1, j === 8 ? INK : c[2]);
      for (let i = 0; i < 5; i++) p.rect(x + 6 + i * 12, top + 6, 4, 24, c[2]);
      p.rect(cx - 9, top + 10, 19, 12, INK);
      p.rect(cx - 8, top + 11, 17, 10, hex("#16323f"));
      p.rect(cx - 6, top + 15, 13, 2, cream);
    } else {
      p.rect(x + 6, top + 8, w - 12, 14, cream);
      for (let i = 0; i < 11; i++) p.rect(x + 10 + i * 4, top + 11, i % 3 === 0 ? 2 : 1, 8, INK);
    }
  }
}
