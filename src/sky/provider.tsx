"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Time } from "@/world/light";
import { TIMES } from "./clock";

type Value = {
  /** null until the browser has worked out the time. */
  phase: Time | null;
  /** true while the sky follows the clock, false while a visitor has picked a time. */
  live: boolean;
  minutes: number;
  cycle: () => void;
};

const Context = createContext<Value>({ phase: null, live: true, minutes: 0, cycle: () => {} });
export const useSky = () => useContext(Context);

export function SkyProvider({ children }: { children: ReactNode }) {
  const [real, setReal] = useState<{ phase: Time; minutes: number } | null>(null);
  const [picked, setPicked] = useState<Time | null>(null);

  useEffect(() => {
    const asked = new URLSearchParams(location.search).get("time") as Time | null;
    if (asked && TIMES.includes(asked)) setPicked(asked);
    const read = () => {
      const { phase, minutes } = window.gurugramSky();
      setReal((r) => (r && r.phase === phase && r.minutes === minutes ? r : { phase, minutes }));
    };
    read();
    const id = setInterval(read, 5000);
    return () => clearInterval(id);
  }, []);

  const phase = real ? (picked ?? real.phase) : null;
  useEffect(() => {
    if (phase) document.documentElement.dataset.time = phase;
  }, [phase]);

  const cycle = useCallback(() => {
    if (!real) return;
    const next = TIMES[(TIMES.indexOf(picked ?? real.phase) + 1) % TIMES.length];
    setPicked(next === real.phase ? null : next); // coming back round to now follows the clock again
  }, [real, picked]);

  const value = useMemo(() => ({ phase, live: picked === null, minutes: real?.minutes ?? 0, cycle }), [phase, picked, real, cycle]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
