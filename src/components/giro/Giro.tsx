"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import type { GarmentHandle, Side } from "@/components/garment/Garment";
import { Recorte } from "@/components/garment/Recorte";
import { getGiro, giroId, type GiroEntry } from "@/lib/giros";
import { FINE_POINTER, gsap, prefersReducedMotion } from "@/lib/motion";
import { asset } from "@/lib/site";
import { Cuadros } from "./cuadros";
import styles from "./Giro.module.css";

export interface GiroHandle extends GarmentHandle {
  /** Una vuelta completa, para presumir la prenda. Termina del lado `to` (o en el que estaba). */
  spin: (to?: Side) => void;
}

interface Props {
  /** Recortes del frente y la espalda ("hoodie-negro-frente"). De ahí sale el id de la vuelta. */
  front: string;
  back: string;
  /** Id de la vuelta, si no es el de los recortes ("persona-orbita"). */
  id?: string;
  alt: string;
  /** Nombre corto para el botón: "Hoodie Estructura 01, Negro". */
  label: string;
  sizes: string;
  priority?: boolean;
  /** Lado con el que se pinta (el HTML del servidor también). */
  initial?: Side;
  /** Desfase del vaivén y de la vuelta de presentación, en segundos. */
  phase?: number;
  /** Con mouse: se voltea al pasar y regresa al salir. */
  hover?: boolean;
  /** La primera vez que se ve da una vuelta completa: así se entiende que se puede girar. */
  demo?: boolean;
  /** Falso = no baja los cuadros todavía (en celular, solo la prenda elegida). */
  active?: boolean;
  noShadow?: boolean;
  className?: string;
  onSide?: (side: Side) => void;
  /** La persona ya la giró: se puede quitar la ayuda. */
  onUse?: () => void;
}

const mod = (a: number) => ((a % 360) + 360) % 360;
const caraDe = (a: number): Side => (mod(a) > 90 && mod(a) < 270 ? "back" : "front");
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Foto nítida de un lado: la alineada con la vuelta o, si no hay, el recorte de siempre. */
function Lado({ entry, recorte, lado, alt, sizes, priority }: { entry: GiroEntry | null; recorte: string; lado: "frente" | "espalda"; alt: string; sizes: string; priority: boolean }) {
  if (!entry?.fotos) return <Recorte id={recorte} sizes={sizes} alt={alt} priority={priority} className={styles.picture} imgClassName={styles.img} />;
  const set = (ext: string) => entry.fotos!.map((t) => `${asset(`${entry.base}/${lado}-${t}.${ext}`)} ${Math.round((t * entry.w) / entry.h)}w`).join(", ");
  return (
    <picture className={styles.picture}>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <img
        className={styles.img}
        src={asset(`${entry.base}/${lado}-${entry.fotos[1] ?? entry.fotos[0]}.webp`)}
        srcSet={set("webp")}
        sizes={sizes}
        alt={alt}
        width={entry.w}
        height={entry.h}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        data-cutout=""
      />
    </picture>
  );
}

/**
 * La prenda (o la persona) que se gira con el dedo o con el mouse: el gesto de la marca.
 *
 *  · Arrastrar la mueve libre, con inercia. Un toque la voltea. Con teclado: Enter la voltea y
 *    las flechas la giran de a poco. Hacia arriba y abajo la página sigue bajando normal.
 *  · Si hay vuelta de 360° (public/media/giros) se pintan sus cuadros en un canvas y, al parar de
 *    frente o de espalda, se enfoca la foto nítida. Si no hay, la foto se voltea en 3D.
 */
export const Giro = forwardRef<GiroHandle, Props>(function Giro(
  { front, back, id, alt, label, sizes, priority = false, initial = "front", phase = 0, hover = false, demo = false, active = true, noShadow = false, className, onSide, onUse },
  ref,
) {
  const entry = getGiro(id ?? giroId(front));
  const conCuadros = Boolean(entry && entry.n > 2);
  const rootRef = useRef<HTMLDivElement>(null);
  const planoRef = useRef<HTMLDivElement>(null);
  const lienzoRef = useRef<HTMLCanvasElement>(null);
  const [side, setSide] = useState<Side>(initial);
  /** El otro lado se baja hasta que la prenda está cerca: en el HTML del servidor va solo uno. */
  const [cerca, setCerca] = useState(false);

  const g = useRef({
    a: initial === "front" ? 0 : 180,
    banco: null as Cuadros | null,
    listo: false,
    pintado: -1,
    dir: 1 as 1 | -1,
    tween: null as gsap.core.Tween | null,
    dormir: 0,
    arrastre: null as null | { id: number; x: number; y: number; a: number; t: number; v: number; ancho: number; movio: boolean },
    /** El clic que sigue a un arrastre no cuenta. */
    ignorar: false,
    usado: false,
    encima: false,
  });

  // ── Pintar ────────────────────────────────────────────────────────────────
  const plano = (a: number) => {
    const el = planoRef.current;
    if (!el) return;
    // Una foto plana de canto se vuelve una raya. Por eso nunca pasa de 62°: ahí se funde un
    // instante y aparece la otra cara, viniendo del otro lado.
    const cerca = Math.round(a / 180) * 180;
    const d = ((a - cerca) * Math.PI) / 180;
    el.style.transform = `rotateY(${(cerca + 62 * Math.sin(d)).toFixed(2)}deg)`;
    el.style.opacity = Math.abs(a - cerca) > 66 ? String(Math.max(0.12, 1 - (Math.abs(a - cerca) - 66) / 24)) : "";
    const cara = caraDe(cerca);
    if (el.dataset.cara !== cara) el.dataset.cara = cara;
  };

  const pintar = () => {
    const s = g.current;
    const root = rootRef.current;
    if (!root) return;
    const modo = root.dataset.modo;
    if (modo === "foto") return;
    if (modo === "plano" || !entry) {
      plano(s.a);
      return;
    }
    const i = Math.round((mod(s.a) / 360) * entry.n) % entry.n;
    const ctx = lienzoRef.current?.getContext("2d");
    const cuadro = s.banco?.at(i, s.dir);
    if (!ctx || !cuadro) return;
    s.pintado = i;
    ctx.clearRect(0, 0, entry.w, entry.h);
    ctx.drawImage(cuadro, 0, 0, entry.w, entry.h);
    // La foto se quita hasta que ya hay un cuadro pintado: nunca se ve un hueco.
    if (modo === "espera") root.dataset.modo = "cuadros";
  };

  /** Empieza a moverse: si ya hay cuadros, el canvas toma el lugar de la foto. */
  const soltar = () => {
    const s = g.current;
    const root = rootRef.current;
    if (!root) return;
    window.clearTimeout(s.dormir);
    s.tween?.kill();
    if (root.dataset.modo === "cuadros") return;
    root.dataset.modo = conCuadros && s.listo && !prefersReducedMotion() ? "espera" : "plano";
    pintar();
  };

  /** Ya paró: de frente o de espalda se enfoca la foto; en otro ángulo se queda el cuadro. */
  const parar = () => {
    const s = g.current;
    const root = rootRef.current;
    if (!root) return;
    const cara = caraDe(s.a);
    const recta = Math.abs(mod(s.a) - (cara === "back" ? 180 : mod(s.a) > 180 ? 360 : 0)) < 0.6;
    if (recta || root.dataset.modo === "plano") {
      s.a = Math.round(s.a / 180) * 180;
      plano(s.a);
      root.dataset.modo = "foto";
      s.dormir = window.setTimeout(() => s.banco?.rest(), 4000);
    }
    setSide(cara);
    onSide?.(cara);
  };

  const ir = (to: number, duration: number, ease: string) => {
    const s = g.current;
    soltar();
    s.dir = to >= s.a ? 1 : -1;
    if (prefersReducedMotion()) {
      s.a = to;
      parar();
      return;
    }
    s.tween = gsap.to(s, { a: to, duration, ease, onUpdate: pintar, onComplete: parar });
  };

  const voltear = (to?: Side): Side => {
    const s = g.current;
    const destino = s.tween?.isActive() ? Number(s.tween.vars.a) : s.a;
    const ahora = caraDe(destino);
    const quiero = to ?? (ahora === "front" ? "back" : "front");
    if (quiero === ahora && Math.abs(destino - Math.round(destino / 180) * 180) < 0.6) return ahora;
    const base = Math.round(destino / 180) * 180;
    const meta = caraDe(base) === quiero ? base : base + 180;
    ir(meta, conCuadros && s.listo ? 1.15 : 0.95, conCuadros && s.listo ? "power2.inOut" : "alvento-giro");
    return quiero;
  };

  const spin = (to?: Side) => {
    const s = g.current;
    if (s.arrastre) return;
    if (prefersReducedMotion()) {
      if (to) voltear(to);
      return;
    }
    const base = Math.round(s.a / 180) * 180;
    ir(base + (to && caraDe(base) !== to ? 540 : 360), conCuadros && s.listo ? 2.3 : 1.7, "power2.inOut");
  };

  useImperativeHandle(ref, () => ({
    turn: voltear,
    spin,
    visible: () => planoRef.current?.querySelector<HTMLImageElement>(`[data-lado='${caraDe(g.current.a)}'] img`) ?? null,
  }));

  // ── Descarga: cuando ya casi se ve, y solo si es la prenda activa ─────────
  useEffect(() => {
    const root = rootRef.current;
    const s = g.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    let vivo = true;
    let presentada = false;
    let espera: gsap.core.Tween | null = null;

    const presentar = () => {
      if (!demo || presentada || s.usado || !active) return;
      presentada = true;
      espera = gsap.delayedCall(0.25 + phase * 0.16, () => {
        if (vivo && !s.usado && !s.encima) spin();
      });
    };
    const bajar = () => {
      if (!conCuadros || !entry || !active) return;
      s.banco ??= new Cuadros(entry);
      s.banco.onOpen = () => {
        const modo = root.dataset.modo;
        if (modo === "espera" || (modo === "cuadros" && !s.tween?.isActive())) pintar();
      };
      s.banco
        .load()
        .then(() => {
          if (!vivo) return;
          s.listo = true;
          // Deja abiertos los primeros para que el arranque sea inmediato.
          s.banco?.at(Math.round((mod(s.a) / 360) * entry.n) % entry.n, 1);
          if (root.dataset.vista === "si") presentar();
        })
        .catch(() => {});
    };
    const cercania = new IntersectionObserver(
      ([e]) => {
        root.toggleAttribute("data-quieta", !e?.isIntersecting);
        if (!e?.isIntersecting) return;
        setCerca(true);
        bajar();
      },
      { rootMargin: "800px 0px" },
    );
    const vista = new IntersectionObserver(
      ([e]) => {
        const si = Boolean(e?.isIntersecting);
        root.dataset.vista = si ? "si" : "no";
        if (si && (s.listo || !conCuadros)) presentar();
      },
      { threshold: 0.55 },
    );
    cercania.observe(root);
    vista.observe(root);
    return () => {
      vivo = false;
      cercania.disconnect();
      vista.disconnect();
      espera?.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- las funciones leen refs.
  }, [active, conCuadros, demo, entry, phase]);

  useEffect(() => {
    const s = g.current;
    return () => {
      s.tween?.kill();
      window.clearTimeout(s.dormir);
      s.banco?.destroy();
      s.banco = null;
      s.listo = false;
    };
  }, []);

  // ── Mouse encima: se voltea y regresa ─────────────────────────────────────
  useEffect(() => {
    const root = rootRef.current;
    if (!hover || !root || !window.matchMedia(FINE_POINTER).matches) return;
    const s = g.current;
    const enter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      s.encima = true;
      voltear(initial === "front" ? "back" : "front");
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      s.encima = false;
      if (!s.arrastre) voltear(initial);
    };
    root.addEventListener("pointerenter", enter);
    root.addEventListener("pointerleave", leave);
    return () => {
      root.removeEventListener("pointerenter", enter);
      root.removeEventListener("pointerleave", leave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- las funciones leen refs.
  }, [hover, initial]);

  // ── Arrastre ──────────────────────────────────────────────────────────────
  const usar = () => {
    if (g.current.usado) return;
    g.current.usado = true;
    onUse?.();
  };

  const down = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const s = g.current;
    s.ignorar = false;
    s.arrastre = { id: e.pointerId, x: e.clientX, y: e.clientY, a: s.a, t: e.timeStamp, v: 0, ancho: e.currentTarget.clientWidth || 300, movio: false };
  };

  const move = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const s = g.current;
    const d = s.arrastre;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.movio) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      d.movio = true;
      d.a = s.a;
      d.x = e.clientX;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // El puntero ya se fue: no pasa nada.
      }
      rootRef.current?.setAttribute("data-agarrada", "");
      soltar();
      usar();
      return;
    }
    // Una vuelta completa = 1.35 veces el ancho de la prenda.
    const a = d.a + (dx * 360) / (clamp(d.ancho, 240, 520) * 1.35);
    const dt = Math.max(1, e.timeStamp - d.t);
    const v = (a - s.a) / dt;
    d.v = d.v * 0.65 + v * 0.35;
    d.t = e.timeStamp;
    if (a !== s.a) s.dir = a > s.a ? 1 : -1;
    s.a = a;
    pintar();
  };

  const up = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const s = g.current;
    const d = s.arrastre;
    if (!d || d.id !== e.pointerId) return;
    s.arrastre = null;
    rootRef.current?.removeAttribute("data-agarrada");
    if (!d.movio) return;
    s.ignorar = true;
    window.setTimeout(() => (s.ignorar = false), 80);
    const v = e.timeStamp - d.t > 90 ? 0 : d.v;
    let lanzada = s.a + clamp(v * 260, -200, 200);
    // Con dos fotos, un jalón voltea una sola vez: si diera la vuelta completa parecería que no hizo nada.
    if (!conCuadros) {
      const de = Math.round(d.a / 180) * 180;
      lanzada = clamp(lanzada, de - 180, de + 180);
      if (Math.abs(lanzada - de) > 50) lanzada = de + Math.sign(lanzada - de) * 180;
    }
    const cara = Math.round(lanzada / 180) * 180;
    const libre = rootRef.current?.dataset.modo !== "plano" && conCuadros && Math.abs(v) < 0.2 && Math.abs(lanzada - cara) > 30;
    const meta = libre ? lanzada : cara;
    ir(meta, clamp(Math.abs(meta - s.a) / 230, 0.35, 1.5), "power3.out");
  };

  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    const paso = e.key === "ArrowRight" ? 45 : e.key === "ArrowLeft" ? -45 : 0;
    if (!paso) return;
    e.preventDefault();
    usar();
    const s = g.current;
    const base = Math.round((s.tween?.isActive() ? Number(s.tween.vars.a) : s.a) / 45) * 45;
    // Sin cuadros solo hay dos caras: se va directo a la otra.
    ir(conCuadros && s.listo ? base + paso : Math.round(s.a / 180) * 180 + Math.sign(paso) * 180, 0.5, "power2.out");
  };

  const prop = entry ? entry.w / entry.h : 1;

  return (
    <div
      ref={rootRef}
      className={`${styles.giro} ${className ?? ""}`}
      data-modo="foto"
      data-side={side}
      data-cuadros={conCuadros ? "" : undefined}
      style={{ "--fase": `${phase}s`, "--prop": prop } as CSSProperties}
    >
      {noShadow ? null : <span className={styles.sombra} aria-hidden="true" />}
      <div className={styles.flota}>
        <div ref={planoRef} className={styles.plano} data-cara={initial} style={{ transform: `rotateY(${initial === "front" ? 0 : 180}deg)` }}>
          <div className={styles.lado} data-lado="front">
            {initial === "front" || cerca ? <Lado entry={entry} recorte={front} lado="frente" alt={alt} sizes={sizes} priority={priority} /> : null}
          </div>
          <div className={`${styles.lado} ${styles.atras}`} data-lado="back">
            {initial === "back" || cerca ? <Lado entry={entry} recorte={back} lado="espalda" alt={initial === "back" ? alt : ""} sizes={sizes} priority={priority && initial === "back"} /> : null}
          </div>
        </div>
        {conCuadros && entry ? <canvas ref={lienzoRef} className={styles.lienzo} width={entry.w} height={entry.h} aria-hidden="true" /> : null}
      </div>
      <button
        type="button"
        className={styles.agarre}
        aria-label={side === "front" ? `Ver espalda: ${label}` : `Ver frente: ${label}`}
        data-testid="turn-btn"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
        onClick={() => {
          if (g.current.ignorar) return;
          usar();
          voltear();
        }}
        onDragStart={(e) => e.preventDefault()}
      />
    </div>
  );
});
