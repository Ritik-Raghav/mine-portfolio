import type { Reply, Request } from "./city.worker.ts";
import { place, type City, type Mover } from "./cybercity.ts";
import type { Time } from "./light.ts";
import { bayer } from "./pixel.ts";

export const ROWS = 300;

type Sprite = Omit<Mover, "px"> & { px: { w: number; h: number }; img: HTMLCanvasElement };
type Layers = {
  W: number;
  sky: HTMLCanvasElement; towers: HTMLCanvasElement; road: HTMLCanvasElement; track: HTMLCanvasElement; front: HTMLCanvasElement;
  clouds: Sprite[]; cars: Sprite[]; train: Sprite;
  beacons: [number, number][];
};

const canvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });

const bake = (px: { w: number; h: number; d: Uint8ClampedArray<ArrayBuffer> }) => {
  const c = canvas(px.w, px.h);
  c.getContext("2d")!.putImageData(new ImageData(px.d, px.w, px.h), 0, 0);
  return c;
};
const sprite = (m: Mover): Sprite => ({ ...m, px: { w: m.px.w, h: m.px.h }, img: bake(m.px) });

const layers = (c: City): Layers => ({
  W: c.W,
  sky: bake(c.sky), towers: bake(c.towers), road: bake(c.road), track: bake(c.track), front: bake(c.front),
  clouds: c.clouds.map(sprite), cars: c.cars.map(sprite), train: sprite(c.train),
  beacons: c.beacons,
});

let worker: Worker | null = null;
let next = 0;
const waiting = new Map<number, (c: City) => void>();
const cache = new Map<string, Promise<Layers>>();

/** Draws the city off the main thread. Both places that show it share the result. */
function load(W: number, time: Time): Promise<Layers> {
  const key = `${W} ${time}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (!worker) {
    worker = new Worker(new URL("./city.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<Reply>) => {
      waiting.get(e.data.id)?.(e.data.city);
      waiting.delete(e.data.id);
    };
  }
  const made = new Promise<City>((done) => {
    const id = next++;
    waiting.set(id, done);
    worker!.postMessage({ id, W, H: ROWS, time } satisfies Request);
  }).then(layers);
  if (cache.size > 7) cache.delete(cache.keys().next().value!);
  cache.set(key, made);
  return made;
}

/** Sixteen masks that eat a picture away in the same ordered pattern the scene is dithered with. */
const dissolve = (() => {
  let masks: HTMLCanvasElement[] | null = null;
  return (step: number) => {
    masks ??= Array.from({ length: 17 }, (_, n) => {
      const c = canvas(16, 16);
      const g = c.getContext("2d")!;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (bayer(x >> 2, y >> 2) * 16 < n) g.fillRect(x, y, 1, 1);
      return c;
    });
    return masks[step];
  };
})();

export class CityStage {
  private g: CanvasRenderingContext2D;
  private now: Layers | null = null;
  private old: HTMLCanvasElement | null = null;
  private since = 0;
  private want = "";
  private fade: boolean;
  private el: HTMLCanvasElement;
  private onReady?: () => void;

  constructor(el: HTMLCanvasElement, o: { fade: boolean; onReady?: () => void }) {
    this.el = el;
    this.fade = o.fade;
    this.onReady = o.onReady;
    this.g = el.getContext("2d")!;
  }

  /** aspect is width over height of the box the scene fills. */
  async show(aspect: number, time: Time) {
    // wide screens get a wider street; narrow ones crop to the middle
    const W = Math.min(760, Math.max(480, Math.ceil((ROWS * aspect) / 20) * 20));
    const key = `${W} ${time}`;
    if (key === this.want) return;
    this.want = key;
    const made = await load(W, time);
    if (key !== this.want) return;
    const same = this.now && this.el.width === W;
    if (same || !this.now) {
      this.old = canvas(W, ROWS);
      if (same) this.old.getContext("2d")!.drawImage(this.el, 0, 0);
      this.since = performance.now();
    } else this.old = null;
    if (this.el.width !== W || this.el.height !== ROWS) {
      this.el.width = W;
      this.el.height = ROWS;
    }
    const first = !this.now;
    this.now = made;
    this.draw(performance.now());
    if (first) this.onReady?.();
  }

  get busy() {
    return this.old !== null;
  }

  draw(ms: number, still = false) {
    const l = this.now;
    if (!l) return;
    const g = this.g;
    const t = still ? 0 : ms / 1000;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, l.W, ROWS);
    const move = (m: Sprite, gap = 0) => g.drawImage(m.img, Math.round(place(m as unknown as Mover, l.W, t, gap)), m.y);
    g.drawImage(l.sky, 0, 0);
    l.clouds.forEach((c) => move(c, 40));
    g.drawImage(l.towers, 0, 0);
    if (still || t % 2.4 < 1.5) {
      g.fillStyle = "#ff4b3a";
      l.beacons.forEach(([x, y]) => g.fillRect(x, y, 1, 2));
    }
    g.drawImage(l.road, 0, 0);
    l.cars.forEach((c) => move(c));
    g.drawImage(l.track, 0, 0);
    move(l.train, 170);
    g.drawImage(l.front, 0, 0);

    if (this.old) {
      const k = Math.floor(((ms - this.since) / 620) * 17);
      if (k > 16 || still) this.old = null;
      else {
        const o = this.old.getContext("2d")!;
        o.globalCompositeOperation = "destination-out";
        o.fillStyle = o.createPattern(dissolve(Math.max(0, k)), "repeat")!;
        o.fillRect(0, 0, l.W, ROWS);
        if (this.old.width === l.W) {
          // where the old picture is still whole, it covers the new one
          g.drawImage(this.old, 0, 0);
        }
      }
    }
    if (this.fade) this.edge(l.W);
  }

  /** The bottom rows break up into the page below. */
  private edge(W: number) {
    const g = this.g;
    g.globalCompositeOperation = "destination-out";
    for (let n = 0; n < 12; n++) {
      const y = ROWS - 1 - n;
      const cover = 1 - n / 12;
      for (let k = 0; k < 4; k++) {
        if (bayer(k, y) > cover) continue;
        for (let x = k; x < W; x += 4) g.fillRect(x, y, 1, 1);
      }
    }
    g.globalCompositeOperation = "source-over";
  }
}
