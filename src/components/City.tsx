"use client";

import { useEffect, useRef, useState } from "react";
import { useSky } from "@/sky/provider";
import { CityStage } from "@/world/stage";
import { Player } from "./Player";
import s from "./site.module.css";

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The living city: sky, clouds, traffic, metro, and Ritik on the pavement. */
export function City({ fade = false, roam = false, start }: { fade?: boolean; roam?: boolean; start: number }) {
  const { phase } = useSky();
  const box = useRef<HTMLDivElement>(null);
  const el = useRef<HTMLCanvasElement>(null);
  const stage = useRef<CityStage | null>(null);
  const [ready, setReady] = useState(false);
  const [near, setNear] = useState(false);

  // the second city, down in the contact section, waits until it is nearly on screen
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "300px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near || !phase) return;
    const st = (stage.current ??= new CityStage(el.current!, { fade, onReady: () => setReady(true) }));
    const fit = () => {
      const b = box.current!;
      st.show(b.clientWidth / b.clientHeight, phase);
    };
    fit();
    let wait = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(wait);
      wait = window.setTimeout(fit, 150);
    });
    ro.observe(box.current!);

    const still = calm();
    let id = 0;
    let last = 0;
    const loop = (ms: number) => {
      if (ms - last > 30) {
        last = ms;
        st.draw(ms, still);
      }
      id = requestAnimationFrame(loop);
    };
    if (!still) id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(wait);
      ro.disconnect();
    };
  }, [near, phase, fade]);

  return (
    <div ref={box} className={s.city}>
      <canvas ref={el} width={480} height={300} aria-hidden />
      {ready && phase && <Player box={box} time={phase} roam={roam} start={start} near={near} />}
    </div>
  );
}
