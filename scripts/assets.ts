// Makes the small pixel assets from code: node scripts/assets.ts
import sharp from "sharp";
import { FACE, FACE_KEY } from "../src/components/face.ts";
import { Px, bayer, hex } from "../src/world/pixel.ts";

const save = (p: Px, scale: number, out: string) =>
  sharp(Buffer.from(p.d.buffer), { raw: { width: p.w, height: p.h, channels: 4 } })
    .resize(p.w * scale, p.h * scale, { kernel: "nearest" }).png({ palette: true }).toFile(out);

const face = new Px(16, 16);
face.rect(0, 0, 16, 16, hex("#f3c61f"));
face.sprite(1, 1, FACE, Object.fromEntries(Object.entries(FACE_KEY).map(([k, v]) => [k, hex(v)])));
await save(face, 4, "src/app/icon.png");
await save(face, 12, "src/app/apple-icon.png");

// the broken edge between the page and the sky above the last section
const edge = new Px(4, 14);
for (let y = 0; y < 14; y++) for (let x = 0; x < 4; x++) if (bayer(x, y) < (y + 0.5) / 14) edge.set(x, y, [0, 0, 0]);
await save(edge, 3, "public/edge.png");
