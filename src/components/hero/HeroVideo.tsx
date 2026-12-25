"use client";

import { useEffect, useRef, useState } from "react";
import { REDUCED_MOTION } from "@/lib/motion";
import { asset } from "@/lib/site";

/**
 * La foto del hero, con vida: el viento, los modelos y la estrella que les da la vuelta.
 *
 * Es un ciclo sin corte (el último cuadro empata con el primero) y su primer cuadro es el mismo
 * póster que ya se ve, así que al arrancar no se nota el cambio. Va mudo, se detiene fuera de
 * la pantalla y no se baja si la persona pidió menos movimiento o ahorro de datos.
 */
export function HeroVideo({ mobile, className }: { mobile: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [on, setOn] = useState(false);

  // Elige horizontal o vertical, y el códec que el aparato abra sin gastar batería.
  useEffect(() => {
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (window.matchMedia(REDUCED_MOTION).matches || saving) return;
    const vertical = window.matchMedia(mobile);
    let alive = true;
    const pick = async () => {
      const kind = vertical.matches ? "cel" : "pc";
      let av1 = false;
      try {
        const info = await navigator.mediaCapabilities.decodingInfo({
          type: "file",
          video: { contentType: 'video/mp4; codecs="av01.0.08M.10"', width: kind === "pc" ? 1920 : 1080, height: kind === "pc" ? 1080 : 1920, bitrate: 1_400_000, framerate: 24 },
        });
        av1 = info.supported && info.powerEfficient;
      } catch {
        // Sin esta función se usa H.264, que abren todos.
      }
      if (!alive) return;
      setOn(false);
      setSrc(asset(`/media/video/hero-${kind}${av1 ? "-av1" : ""}.mp4`));
    };
    void pick();
    const change = () => void pick();
    vertical.addEventListener("change", change);
    return () => {
      alive = false;
      vertical.removeEventListener("change", change);
    };
  }, [mobile]);

  // Solo corre mientras se ve.
  useEffect(() => {
    const video = ref.current;
    if (!video || !src) return;
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    watcher.observe(video);
    return () => watcher.disconnect();
  }, [src]);

  if (!src) return null;
  return (
    <video
      key={src}
      ref={ref}
      className={className}
      src={src}
      muted
      loop
      playsInline
      autoPlay
      preload="auto"
      disablePictureInPicture
      aria-hidden="true"
      tabIndex={-1}
      data-on={on ? "" : undefined}
      data-testid="hero-video"
      onPlaying={() => setOn(true)}
      onTimeUpdate={(e) => {
        // Por si el aviso de arriba se perdió con la compu ocupada: si avanza, ya se ve.
        if (!on && e.currentTarget.currentTime > 0) setOn(true);
      }}
    />
  );
}
