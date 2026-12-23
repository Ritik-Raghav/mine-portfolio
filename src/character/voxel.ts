import * as THREE from "three";
import type { Time } from "../world/light.ts";
import { noise } from "../world/pixel.ts";

type Fill = (x: number, y: number, z: number) => string | null;

const FACES: { n: [number, number, number]; v: [number, number, number][] }[] = [
  { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

/** Turns a colour function over a grid into one mesh, keeping only the faces you can see. */
function voxels(w: number, h: number, d: number, fill: Fill, size = 1, grain = 0.07) {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color();
  const at = (x: number, y: number, z: number) =>
    x < 0 || y < 0 || z < 0 || x >= w || y >= h || z >= d ? null : fill(x, y, z);
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++)
      for (let z = 0; z < d; z++) {
        const k = at(x, y, z);
        if (!k) continue;
        c.set(k).multiplyScalar(1 + (noise(x * 7.7 + z * 3.1, y * 5.3 + z * 9.1, w + h) - 0.5) * 2 * grain);
        for (const f of FACES) {
          if (at(x + f.n[0], y + f.n[1], z + f.n[2])) continue;
          const i = pos.length / 3;
          for (const v of f.v) {
            pos.push((x + v[0] - w / 2) * size, (y + v[1]) * size, (z + v[2] - d / 2) * size);
            nor.push(...f.n);
            col.push(c.r, c.g, c.b);
          }
          idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
        }
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
}

const pivot = (mesh: THREE.Object3D, x: number, y: number, z: number, hang = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  mesh.position.y = -hang;
  g.add(mesh);
  return g;
};

type Character = {
  group: THREE.Group;
  /** t in seconds; stride is 0 (standing) to 1 (walking); air is true mid-jump. */
  pose: (t: number, stride: number, air?: boolean, wave?: number) => void;
};

const SKIN = { base: "#bd8660", light: "#c99169", dark: "#a5714e", lip: "#8f5546" };
const HAIR = ["#1b181b", "#262124", "#352e31", "#463c3e"];

const CAP = { main: "#1f8f91", light: "#2ba5a5", dark: "#166c70" };

/** A baseball cap worn backwards: strap and gap over the forehead, brim behind. */
function buildCap() {
  const { main, light, dark } = CAP;
  const cap = voxels(18, 8, 24, (cx, y, cz) => {
    const x = cx - 8.5;
    const z = cz - 14.5;
    const out = Math.hypot(x, z);
    // brim, drooping a little toward its end and sides
    const back = -z - 6;
    if (back > 0 && back <= 8.6 && Math.hypot(x / 6.6, Math.max(0, back - 2) / 6.8) <= 1) {
      const drop = back > 5 || Math.abs(x) > 5 ? 0 : 1;
      if (y === drop) return Math.abs(x) > 5 || back > 7 ? dark : main;
    }
    if (y < 1) return null;
    if (Math.hypot(out / 8.3, (y - 1) / 6.7) > 1) return null;
    if (y === 6 && out < 1.5) return dark;
    if (z > 3) {
      if (y === 1) return light;
      if (Math.abs(x) < (y === 2 ? 3.6 : y === 3 ? 2.6 : 0)) return HAIR[(cx + y) % 3];
    }
    if (y === 1) return dark;
    // seams between the panels
    if (Math.abs(x) < 1 || Math.abs(Math.abs(x) - Math.abs(z) * 1.7) < 0.6) return dark;
    return y >= 5 ? light : main;
  }, 0.8, 0.04);
  cap.position.set(0, 8, -2);
  return cap;
}

function buildHead() {
  const hairTone = (x: number, y: number, z: number) =>
    HAIR[Math.min(3, Math.floor(noise(x / 1.7 + 9, y / 2.3 + z / 1.9, 12) * 3 + (y > 14 ? 1 : 0)))];
  const fringe = [11, 10, 11, 12, 11, 10, 10, 11, 12, 11, 10, 11, 10, 11];
  const fill: Fill = (x, y, z) => {
    const skull = x >= 2 && x <= 13 && y >= 1 && y <= 13 && z >= 2 && z <= 13;
    // under the cap
    if (y > 12 || (y > 9 && Math.hypot(x - 7.5, z - 7.5) > (z < 7 ? 6.9 : 7.9))) return null;
    if (z === 14 && x >= 1 && x <= 14 && y >= fringe[x - 1] && y < 13) return hairTone(x, y, z);
    if ((x === 1 || x === 14) && z >= 1 && z <= 12 && y >= (z > 9 ? 8 : z > 6 ? 9 : 4) && y < 13) return hairTone(x, y, z);
    if (z === 1 && x >= 1 && x <= 14 && y >= 3 + Math.round(noise(x / 1.4, 2, 6) * 2) && y < 13) return hairTone(x, y, z);
    if ((x === 1 || x === 14) && y >= 6 && y <= 8 && z >= 7 && z <= 8) return SKIN.dark;
    // beard: full jaw, moustache, slightly proud of the face
    const jaw = y <= 3 || (y <= 6 && (x <= 3 || x >= 12)) || (y === 5 && x >= 5 && x <= 10);
    if (z === 14) {
      if (x >= 7 && x <= 8 && y >= 6 && y <= 8) return y === 8 ? SKIN.base : SKIN.light;
      if (x >= 3 && x <= 12 && y >= 1 && y <= 2) return HAIR[(x + y) % 2];
      if (y === 5 && x >= 5 && x <= 10) return HAIR[x % 2];
      return null;
    }
    if (y === 0 && x >= 4 && x <= 11 && z >= 8 && z <= 13) return HAIR[1];
    if (!skull) return null;
    if (z === 13) {
      if (jaw) return HAIR[(x * 3 + y) % 2];
      if (y === 4 && x >= 6 && x <= 9) return SKIN.lip;
      if (y === 4) return HAIR[1];
      if (y === 8 || y === 9) {
        if (x === 5 || x === 10) return "#17131a";
        if (x === 4 || x === 11) return "#f4efe6";
      }
      if (y === 10 && ((x >= 3 && x <= 6) || (x >= 9 && x <= 12))) return HAIR[0];
      if (y === 7 && (x === 4 || x === 5 || x === 10 || x === 11)) return SKIN.dark;
    }
    if ((x === 2 || x === 13) && z >= 7 && y <= 6 && y <= 7 - (13 - z) * 0.2) return HAIR[(z + y) % 2];
    return y > 8 ? SKIN.light : SKIN.base;
  };
  const head = new THREE.Group();
  head.add(voxels(16, 18, 16, fill, 0.8, 0.05));
  head.add(buildCap());
  const cup: Fill = (x, y, z) => (Math.hypot(y - 3, z - 3) < 3.6 ? (x === 0 ? "#177f82" : "#2b3140") : null);
  for (const s of [-1, 1]) {
    const m = voxels(3, 7, 7, (x, y, z) => cup(s < 0 ? x : 2 - x, y, z), 0.8, 0.04);
    m.position.set(s * 6.7, 3.4, 0);
    head.add(m);
  }
  const band = voxels(18, 10, 3, (x, y) => {
    const r = Math.hypot((x - 8.5) / 8.9, y / 9.4);
    return r > 0.88 && r < 1.05 ? "#2b3140" : null;
  }, 0.8, 0.03);
  band.position.set(0, 7.5, 0);
  head.add(band);
  return head;
}

/** Ritik: full beard, teal cap worn backwards, mustard hoodie, headphones. */
function ritik(): Character {
  const top = ["#e3a622", "#d1941a", "#f0b93a"];
  const group = new THREE.Group();
  const body = new THREE.Group();

  const torso = voxels(9, 9, 5, (x, y, z) => {
    if (y === 8 && x >= 3 && x <= 5 && z >= 3) return "#f4efe6";
    if (z === 4 && y <= 3 && x >= 2 && x <= 6) return top[1];
    if (z === 4 && (x === 3 || x === 5) && y >= 5) return "#fff3cf";
    if (y === 0) return top[1];
    return (x + y * 3) % 5 === 0 ? top[2] : top[0];
  });
  torso.position.y = 7;
  body.add(torso);
  const hood = voxels(9, 4, 4, (x, y, z) => (z < 3 || x === 0 || x === 8 ? top[y === 3 ? 2 : 1] : null));
  hood.position.set(0, 13.4, -2.6);
  body.add(hood);

  const arm = (s: number) => {
    const m = voxels(3, 8, 3, (x, y) => (y >= 2 ? top[(x + y) % 4 === 0 ? 2 : 0] : y === 0 ? SKIN.dark : SKIN.base));
    const g = pivot(m, s * 5.9, 15.4, 0, 7.4);
    body.add(g);
    return g;
  };
  const leg = (s: number) => {
    const m = voxels(4, 8, 5, (x, y, z) => {
      if (y === 0) return "#cfd3d6";
      if (y <= 1) return z >= 1 ? "#f4f3ee" : "#dcdcd8";
      if (z > 3 || z < 1) return null;
      return ["#3d5a83", "#36517a", "#46668f"][(x * 2 + y) % 3];
    }, 1, 0.05);
    const g = pivot(m, s * 2.2, 7.6, 0, 7.6);
    group.add(g);
    return g;
  };
  const arms = [arm(-1), arm(1)];
  const legs = [leg(-1), leg(1)];
  const head = pivot(buildHead(), 0, 15.6, 0.3);
  body.add(head);
  group.add(body);

  return {
    group,
    pose(t, stride, air = false, wave = 0) {
      const s = Math.sin(t * 9.5) * stride;
      legs[0].rotation.x = air ? -0.7 : s * 0.72;
      legs[1].rotation.x = air ? 0.5 : -s * 0.72;
      arms[0].rotation.x = air ? -2.5 : -s * 0.62;
      arms[1].rotation.x = air ? -2.5 : s * 0.62;
      arms[0].rotation.z = -0.06;
      arms[1].rotation.z = 0.06 + wave * (2.5 + Math.sin(t * 13) * 0.32);
      body.position.y = Math.abs(Math.cos(t * 9.5)) * 0.55 * stride + Math.sin(t * 2.1) * 0.12 * (1 - stride);
      head.rotation.z = Math.sin(t * 4.75) * 0.035 * stride;
      head.rotation.x = Math.sin(t * 1.3) * 0.03;
    },
  };
}

const LAMP: Record<Time, { sky: string; ground: string; fill: number; sun: string; power: number; from: [number, number, number] }> = {
  morning: { sky: "#fff0dc", ground: "#8a8a78", fill: 1.9, sun: "#ffdfb0", power: 2.3, from: [40, 34, 45] },
  day: { sky: "#fff6e6", ground: "#7f8a70", fill: 2.1, sun: "#fff3da", power: 2.2, from: [-30, 50, 45] },
  sunset: { sky: "#ffd9c8", ground: "#8a6a74", fill: 1.8, sun: "#ffb374", power: 2.5, from: [-46, 24, 40] },
  night: { sky: "#8fa2e6", ground: "#3a4166", fill: 1.7, sun: "#ffd190", power: 1.9, from: [16, 56, 30] },
};

/** Renders the character into a canvas at low resolution so its pixels match the scene behind it. */
export class CharacterView {
  readonly scene = new THREE.Scene();
  readonly renderer: THREE.WebGLRenderer;
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400);
  private body = ritik();
  private fill = new THREE.HemisphereLight();
  private sun = new THREE.DirectionalLight();
  private shadow = new THREE.Mesh(
    new THREE.CircleGeometry(8, 14).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: "#141a2c", transparent: true, opacity: 0.32, depthWrite: false }),
  );
  private pixel: number;

  constructor(canvas: HTMLCanvasElement, pixel: number) {
    this.pixel = pixel;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
    this.renderer.setPixelRatio(1);
    this.scene.add(this.fill, this.sun, this.shadow, this.body.group);
    this.camera.position.set(0, 40, 150);
    this.camera.lookAt(0, 15, 0);
  }

  setTime(time: Time) {
    const l = LAMP[time];
    this.fill.color.set(l.sky);
    this.fill.groundColor.set(l.ground);
    this.fill.intensity = l.fill;
    this.sun.color.set(l.sun);
    this.sun.intensity = l.power;
    this.sun.position.set(...l.from);
  }

  /** width and height in CSS pixels; the figure is about 30 units tall. */
  resize(w: number, h: number) {
    const cw = Math.max(1, Math.round(w / this.pixel));
    const ch = Math.max(1, Math.round(h / this.pixel));
    this.renderer.setSize(cw, ch, false);
    const half = 20;
    this.camera.top = half;
    this.camera.bottom = -half;
    this.camera.left = (-half * cw) / ch;
    this.camera.right = (half * cw) / ch;
    this.camera.updateProjectionMatrix();
  }

  render(t: number, o: { stride: number; turn: number; y?: number; air?: boolean; wave?: number }) {
    this.body.pose(t, o.stride, o.air, o.wave);
    this.body.group.rotation.y = o.turn;
    this.body.group.position.y = o.y ?? 0;
    this.shadow.scale.setScalar(1 - Math.min(0.45, (o.y ?? 0) * 0.035));
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
    this.renderer.dispose();
  }
}
