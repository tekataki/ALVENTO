"use client";

import { useEffect, useRef, useState } from "react";
import { REDUCED_MOTION } from "@/lib/motion";
import { asset } from "@/lib/site";
import styles from "./Footer.module.css";

/**
 * La estrella 3D de ALVENTO, girando. Va sobre negro y se funde con la noche (mix-blend-mode).
 * Se baja hasta que casi se ve, se detiene fuera de la pantalla y se acelera si la tocas.
 */
export function FooterStar() {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia(REDUCED_MOTION).matches) return;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        video.preload = "auto";
        near.disconnect();
      },
      { rootMargin: "900px 0px" },
    );
    const seen = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    near.observe(video);
    seen.observe(video);
    return () => {
      near.disconnect();
      seen.disconnect();
    };
  }, []);

  // Un empujón: toma vuelo y se va frenando sola.
  const frame = useRef(0);
  const push = () => {
    const video = ref.current;
    if (!video || video.paused) return;
    window.cancelAnimationFrame(frame.current);
    let rate = 5;
    const step = () => {
      rate += (1 - rate) * 0.022;
      video.playbackRate = Math.max(1, Math.round(rate * 20) / 20);
      if (rate > 1.03) frame.current = window.requestAnimationFrame(step);
      else video.playbackRate = 1;
    };
    step();
  };
  useEffect(() => () => window.cancelAnimationFrame(frame.current), []);

  return (
    <button type="button" className={styles.star} onClick={push} onPointerEnter={(e) => e.pointerType === "mouse" && push()} aria-label="Impulsar la estrella de ALVENTO" data-testid="footer-star">
      {/* eslint-disable-next-line @next/next/no-img-element -- póster del video, ya en su tamaño. */}
      <img src={asset("/media/video/estrella.webp")} alt="" width={840} height={840} loading="lazy" decoding="async" data-off={on ? "" : undefined} />
      <video ref={ref} muted loop playsInline preload="none" disablePictureInPicture aria-hidden="true" tabIndex={-1} data-on={on ? "" : undefined} onPlaying={() => setOn(true)}>
        <source src={asset("/media/video/estrella.mp4")} type="video/mp4" />
      </video>
    </button>
  );
}
