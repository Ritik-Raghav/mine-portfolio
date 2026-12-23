"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";
import { PixelIcon } from "./PixelIcon";
import s from "./site.module.css";

type Props = { title: string; name: string; poster: StaticImageData; alt: string; sizes: string };

/** A silent looping recording. It loads and plays only while it is on screen, and can be paused. */
export function Clip({ title, name, poster, alt, sizes }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const wanted = useRef(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = video.current!;
    const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    wanted.current = !saving && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && wanted.current) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.3 });
    seen.observe(v);
    return () => seen.disconnect();
  }, []);

  const toggle = () => {
    const v = video.current!;
    wanted.current = v.paused;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <figure className={`${s.window} notch`}>
      <figcaption>
        {title}
        <button type="button" onClick={toggle} aria-label={playing ? "Pause the Shopinger recording" : "Play the Shopinger recording"}>
          <PixelIcon name={playing ? "pause" : "play"} />
        </button>
      </figcaption>
      <div className={s.screen}>
        <Image src={poster} alt={alt} sizes={sizes} quality={90} />
        <video ref={video} width={poster.width} height={poster.height} muted loop playsInline preload="none" aria-hidden tabIndex={-1} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}>
          <source src={`/${name}.webm`} type="video/webm" />
          <source src={`/${name}.mp4`} type="video/mp4" />
        </video>
      </div>
    </figure>
  );
}
