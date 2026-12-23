import { cybercity, type City } from "./cybercity.ts";
import type { Time } from "./light.ts";
import type { Px } from "./pixel.ts";

export type Request = { id: number; W: number; H: number; time: Time };
export type Reply = { id: number; city: City };

const buffers = (c: City): Px[] => [c.sky, c.towers, c.road, c.track, c.front, c.train.px, ...c.clouds.map((m) => m.px), ...c.cars.map((m) => m.px)];

self.onmessage = (e: MessageEvent<Request>) => {
  const { id, W, H, time } = e.data;
  const city = cybercity(W, H, time);
  const reply: Reply = { id, city };
  (self as unknown as Worker).postMessage(reply, buffers(city).map((p) => p.d.buffer));
};
