import { fbm, hex, ramp, Px, type RGB, type Ramp } from "./pixel.ts";

export type Time = "morning" | "day" | "sunset" | "night";

export type Light = {
  sky: Ramp;
  cloud: Ramp;
  haze: RGB;
  /** Colour washed over the land, and how much of it. */
  tint: RGB;
  amount: number;
  /** Multiplies land brightness. */
  gain: number;
  lit: number;
};

export const LIGHT: Record<Time, Light> = {
  morning: {
    sky: ramp("#6fa9d8 #8cbde0 #abcfe4 #c9dde2 #e6e2d3 #f6dfc0"),
    cloud: ramp("#c3b9c9 #dccbd0 #f1dcd3 #fdf0e2 #fffaf0"),
    haze: hex("#e3d9cf"), tint: hex("#f2cfa0"), amount: 0.13, gain: 1, lit: 0,
  },
  day: {
    sky: ramp("#3f94dc #57a5e4 #72b5ea #90c6ee #b2d7ef #d6e6e4"),
    cloud: ramp("#a9c0da #c6d6e6 #e2ebf1 #f7f8f4 #ffffff"),
    haze: hex("#bcd6e4"), tint: hex("#ffffff"), amount: 0, gain: 1, lit: 0,
  },
  sunset: {
    sky: ramp("#8b87c6 #ac92c6 #d29fbe #eeac9f #f9c086 #ffdc98"),
    cloud: ramp("#b77fa4 #d891a0 #f0a994 #fbcb9c #ffeabf"),
    haze: hex("#e6a07e"), tint: hex("#e8793f"), amount: 0.24, gain: 0.86, lit: 0.45,
  },
  night: {
    sky: ramp("#0d1533 #131e45 #1c2b59 #28396c #38497b #525a83"),
    cloud: ramp("#1b2850 #25345f #324370 #435382 #596792"),
    haze: hex("#3a4874"), tint: hex("#1d2b66"), amount: 0.5, gain: 0.5, lit: 0.85,
  },
};

export function moon(p: Px, x: number, y: number, rad: number) {
  const m = ramp("#b9b28f #d8d0a8 #f1eac4 #fdf9e0");
  for (let j = -rad; j <= rad; j++)
    for (let i = -rad; i <= rad; i++) {
      if (i * i + j * j > rad * rad) continue;
      p.shade(x + i, y + j, m, 0.85 - (i + j) / (rad * 5) - (fbm((x + i) / 5, (y + j) / 5, 8) > 0.56 ? 0.32 : 0));
    }
}
