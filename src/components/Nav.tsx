"use client";

import { useEffect, useState } from "react";
import { ME, NAV } from "@/content";
import { clock } from "@/sky/clock";
import { useSky } from "@/sky/provider";
import { FACE, FACE_KEY } from "./face";
import { PixelIcon } from "./PixelIcon";
import s from "./site.module.css";

export function Face({ size = 2.5 }: { size?: number }) {
  return (
    <svg width={14 * size} height={14 * size} viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden>
      {FACE.flatMap((r, y) => [...r].map((c, x) => (FACE_KEY[c] ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={FACE_KEY[c]} /> : null)))}
    </svg>
  );
}

function SkyButton() {
  const { phase, live, minutes, cycle } = useSky();
  const now = clock(minutes);
  return (
    <button type="button" className={s.sky} onClick={cycle} aria-label={phase ? `Gurugram time is ${now}. Showing ${phase}. Change the time of day` : "Change the time of day"} title="Change the time of day">
      {phase && <PixelIcon name={phase} />}
      <span>{phase ? (live ? now : phase) : ""}</span>
    </button>
  );
}

export function Nav() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);
  return (
    <header className={s.header}>
      <nav className={`${s.nav} notch`} aria-label="Main">
        <a href="#top" className={s.logo}><Face /><span>{ME.full.toLowerCase()}</span></a>
        <ul id="menu" className={open ? s.open : undefined}>
          {NAV.map((l) => <li key={l.href}><a href={l.href} onClick={() => setOpen(false)}>{l.label}</a></li>)}
        </ul>
        <SkyButton />
        <a href="#contact" className={`${s.btn} ${s.main} ${s.navCta} notch`}>say hi</a>
        <button type="button" className={s.menu} aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
          <PixelIcon name={open ? "close" : "menu"} />
        </button>
      </nav>
    </header>
  );
}
