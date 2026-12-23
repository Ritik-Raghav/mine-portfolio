"use client";

import { useEffect, useRef, useState } from "react";
import { ME } from "@/content";
import { PixelIcon } from "./PixelIcon";
import s from "./site.module.css";

export function CopyEmail() {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ME.email);
      setState("copied");
    } catch {
      setState("failed");
    }
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2200);
  };
  return (
    <button type="button" className={`${s.btn} ${s.main} notch`} onClick={copy}>
      <PixelIcon name={state === "copied" ? "check" : "copy"} />
      <span aria-live="polite">{state === "copied" ? "copied" : state === "failed" ? "select it below" : "copy my email"}</span>
    </button>
  );
}
