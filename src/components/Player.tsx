"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { CharacterView } from "@/character/voxel";
import { clock } from "@/sky/clock";
import type { Time } from "@/world/light";
import { calm } from "./City";
import s from "./site.module.css";

const LINES = [
  () => "hi! i'm ritik",
  () => `it's ${clock(window.gurugramSky().minutes)} here in gurugram`,
  () => "need a website?",
  () => "thanks for stopping by",
];

type Props = { box: RefObject<HTMLDivElement | null>; time: Time; roam: boolean; start: number; near: boolean };

/** Click him and he waves and says hi. Click the ground, or use the arrow keys, and he walks. Space makes him jump. */
export function Player({ box, time, roam, start, near }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const tail = useRef<HTMLElement>(null);
  const view = useRef<CharacterView | null>(null);
  const [text, setText] = useState("");
  const [ok, setOk] = useState(false);
  const clicks = useRef(0);
  const hush = useRef(0);
  const st = useRef({ x: start, y: 0, vy: 0, turn: 0, goal: start, rest: 0, wave: 0, driven: -1e9, talking: false });

  const say = useCallback((line: string, ms = 3400) => {
    setText(line);
    st.current.talking = true;
    st.current.goal = st.current.x;
    st.current.wave = ms / 1000 - 1;
    clearTimeout(hush.current);
    hush.current = window.setTimeout(() => {
      setText("");
      st.current.talking = false;
      st.current.rest = 0;
    }, ms);
  }, []);
  useEffect(() => () => clearTimeout(hush.current), []);

  useEffect(() => {
    let gone = false;
    import("@/character/voxel").then(({ CharacterView }) => {
      if (gone) return;
      try {
        view.current = new CharacterView(canvas.current!, 2);
      } catch {
        return; // no WebGL: the city still works without him
      }
      view.current.setTime(time);
      setOk(true);
    });
    return () => {
      gone = true;
      view.current?.dispose();
      view.current = null;
    };
    // built once; the light is changed below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => view.current?.setTime(time), [time]);

  useEffect(() => {
    if (!ok || !roam) return;
    const a = setTimeout(() => say(LINES[0]()), 900);
    const b = setTimeout(() => {
      if (clicks.current === 0) say(matchMedia("(pointer: coarse)").matches ? "tap me, or tap where i should walk" : "click me, or use the arrow keys", 4200);
    }, 5600);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [ok, roam, say]);

  useEffect(() => {
    if (!ok || !near) return;
    const el = box.current!;
    const still = calm();
    const keys = new Set<string>();
    const p = st.current;
    let size = 0;
    const fit = () => {
      size = Math.round(Math.min(el.clientHeight * 0.33, 330) / 2) * 2;
      figure.current!.style.width = `${size}px`;
      figure.current!.style.height = `${size}px`;
      view.current!.resize(size, size);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);

    const onScreen = () => {
      const r = el.getBoundingClientRect();
      return r.top > -r.height * 0.6 && r.bottom < innerHeight + r.height * 0.6;
    };
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !onScreen()) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        keys.add(e.key);
        p.driven = performance.now();
      }
      // space still scrolls the page unless the visitor is busy driving him
      const driving = performance.now() - p.driven < 6000;
      if (e.key === " " && driving && !(e.target as HTMLElement).closest("a, button, input")) {
        e.preventDefault();
        p.driven = performance.now();
        if (p.y === 0) p.vy = 48;
      }
    };
    const up = (e: KeyboardEvent) => keys.delete(e.key);
    const walk = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      if ((e.clientY - r.top) / r.height < 0.7) return;
      p.goal = (e.clientX - r.left) / r.width;
      p.driven = performance.now();
      p.talking = false;
    };
    if (roam) {
      addEventListener("keydown", down);
      addEventListener("keyup", up);
      el.addEventListener("click", walk);
    }

    let id = 0;
    let last = performance.now();
    const loop = (ms: number) => {
      // a frame can be stamped earlier than the moment this started
      const dt = Math.min(0.05, Math.max(0, (ms - last) / 1000));
      last = ms;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const edge = Math.max(0.07, (size * 0.3) / w);
      let move = (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0);
      if (move) {
        p.goal = p.x;
        p.driven = ms;
      } else if (Math.abs(p.goal - p.x) * w > 3) move = Math.sign(p.goal - p.x);
      else if (roam && !still && !p.talking && ms - p.driven > 7000) {
        p.rest += dt;
        if (p.rest > 3.2) {
          p.rest = 0;
          p.goal = Math.min(1 - edge, Math.max(edge, p.x > 0.5 ? 0.16 + Math.random() * 0.26 : 0.58 + Math.random() * 0.26));
        }
      }
      p.x = Math.min(1 - edge, Math.max(edge, p.x + (move * dt * size * 0.42) / w));
      if (p.x === edge || p.x === 1 - edge) p.goal = p.x;
      p.vy -= 150 * dt;
      p.y = Math.max(0, p.y + p.vy * dt);
      if (p.y === 0) p.vy = Math.max(0, p.vy);
      p.wave = Math.max(0, p.wave - dt);
      p.turn += (move * 1.2 - p.turn) * Math.min(1, dt * 9);

      const px = Math.round(p.x * w);
      const top = h * 0.945 - size * 0.86;
      figure.current!.style.transform = `translate(${px - size / 2}px, ${Math.round(top)}px)`;
      view.current!.render(still && !move && p.y === 0 && !p.wave ? 0 : ms / 1000, { stride: move ? 1 : 0, turn: p.turn, y: p.y, air: p.y > 0.5, wave: p.wave > 0 && !move ? 1 : 0 });

      const b = bubble.current;
      if (b && b.offsetWidth) {
        const half = b.offsetWidth / 2;
        const bx = Math.min(w - half - 14, Math.max(half + 14, px));
        b.style.transform = `translate(${Math.round(bx - half)}px, ${Math.round(top + size * 0.06 - b.offsetHeight - (p.y * size) / 40)}px)`;
        tail.current!.style.left = `${Math.round(Math.min(b.offsetWidth - 24, Math.max(12, px - bx + half - 6)))}px`;
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      el.removeEventListener("click", walk);
    };
  }, [ok, near, roam, box]);

  return (
    <>
      <div ref={figure} className={s.figure} data-on={ok || undefined}>
        <canvas ref={canvas} aria-hidden />
        <button
          type="button"
          aria-label="Say hi to Ritik"
          onClick={(e) => {
            e.stopPropagation();
            say(LINES[clicks.current++ % LINES.length]());
          }}
        />
      </div>
      <div ref={bubble} className={s.bubble} role="status" data-on={text ? true : undefined}>
        {text}
        <i ref={tail} aria-hidden />
      </div>
    </>
  );
}
