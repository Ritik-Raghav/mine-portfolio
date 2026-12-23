"use client";

import { useEffect, useRef, useState } from "react";
import { OrderScene, SCENE, STOPS, type OrderEvent, type Phase } from "@/order/scene";
import { useSky } from "@/sky/provider";
import { calm } from "./City";
import s from "./site.module.css";

const LOG: Record<OrderEvent, (n: number) => string> = {
  checkout: (n) => `Order ${n} created.`,
  "double click": (n) => `Second click on buy. Same key as order ${n}, so no second order.`,
  stock: () => "One unit reserved. Nobody else can buy it now.",
  payment: () => "Waiting for the payment webhook.",
  webhook: () => "Webhook arrived, signature checked, payment recorded.",
  "webhook again": () => "Same webhook again. Already handled, so it's ignored.",
  shipping: () => "Label printed, courier pickup booked.",
  done: (n) => `Order ${n} is on its way.`,
};

export function OrderLine() {
  const { phase: time } = useSky();
  const el = useRef<HTMLCanvasElement>(null);
  const signs = useRef<HTMLOListElement>(null);
  const scene = useRef<OrderScene | null>(null);
  const order = useRef(1041);
  const [phase, setPhase] = useState<Phase>("idle");
  const [paid, setPaid] = useState(false);
  const [log, setLog] = useState<{ id: number; text: string; odd: boolean }[]>([]);

  useEffect(() => {
    if (!time) return;
    if (scene.current) {
      scene.current.setTime(time);
      return;
    }
    let id = 0;
    scene.current = new OrderScene(time, (e) => {
      if (e === "checkout") {
        order.current++;
        setPaid(false);
      }
      if (e === "webhook") setPaid(true);
      if (e === "checkout" || e === "stock" || e === "payment" || e === "shipping" || e === "done") setPhase(e);
      const line = { id: id++, text: LOG[e](order.current), odd: e === "double click" || e === "webhook again" };
      setLog((l) => [...(e === "checkout" ? [] : l), line].slice(-4));
    });
  }, [time]);

  useEffect(() => {
    const c = el.current!;
    const g = c.getContext("2d")!;
    let id = 0;
    let last = 0;
    let cam = 0;
    let seen = false;
    const small = matchMedia("(max-width: 660px)"); // same width as the aspect-ratio rule in the stylesheet
    const fast = calm() ? 3 : 1;
    const loop = (ms: number) => {
      const o = scene.current;
      if (o && ms - last > 30) {
        const dt = Math.min(0.05, (ms - last) / 1000);
        last = ms;
        for (let i = 0; i < fast; i++) o.step(dt);
        o.draw();
        // a phone shows part of the line and follows the parcel along it
        const view = small.matches ? 176 : SCENE.w;
        if (c.width !== view) {
          c.width = view;
          c.height = SCENE.h;
        }
        const goal = Math.min(SCENE.w - view, Math.max(0, (o.phase === "idle" ? 46 : o.x) - view / 2));
        cam += (goal - cam) * 0.12;
        const zoom = c.clientWidth / view;
        signs.current!.style.width = `${SCENE.w * zoom}px`;
        signs.current!.style.transform = `translateX(${-Math.round(cam) * zoom}px)`;
        g.putImageData(new ImageData(o.px.d, SCENE.w, SCENE.h), -Math.round(cam), 0);
      }
      id = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === seen) return;
      seen = e.isIntersecting;
      if (seen) id = requestAnimationFrame(loop);
      else cancelAnimationFrame(id);
    });
    io.observe(c);
    return () => {
      io.disconnect();
      cancelAnimationFrame(id);
    };
  }, []);

  const busy = phase !== "idle" && phase !== "done";
  return (
    <div className={`${s.order} notch`}>
      <div className={s.belt}>
        <canvas ref={el} width={SCENE.w} height={SCENE.h} role="img" aria-label="A parcel on a conveyor belt passing checkout, stock, payment and shipping" />
        <ol ref={signs} className={s.signs} aria-hidden>
          {STOPS.map((x) => <li key={x.phase} style={{ left: `${(x.x / SCENE.w) * 100}%` }}>{x.name}</li>)}
        </ol>
      </div>
      <div className={s.orderBar}>
        <div className={s.row}>
          <button type="button" className={`${s.btn} ${s.main} notch`} onClick={() => scene.current?.buy()}>{phase === "done" ? "buy again" : busy ? "buy (try twice)" : "buy"}</button>
          <button type="button" className={`${s.btn} notch`} disabled={!paid} onClick={() => scene.current?.duplicate()}>resend webhook</button>
        </div>
        <ol className={s.log} aria-live="polite">
          {log.length === 0 && <li>Nothing on the line yet.</li>}
          {log.map((l) => <li key={l.id} data-odd={l.odd || undefined}>{l.text}</li>)}
        </ol>
      </div>
    </div>
  );
}
