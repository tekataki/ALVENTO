"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Estrella } from "@/components/brand/Emblema";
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
  /** Hay varias a la vista y esta es la elegida: sus cuadros se bajan antes que los de las demás. */
  primero?: boolean;
  noShadow?: boolean;
  /**
   * Es una persona de pie: no flota como la ropa y trae un aro en el piso, con la estrella de la
   * marca dando la vuelta junto con ella.
   */
  firme?: boolean;
  className?: string;
  onSide?: (side: Side) => void;
  /** La persona ya la giró: se puede quitar la ayuda. */
  onUse?: () => void;
}

const mod = (a: number) => ((a % 360) + 360) % 360;
const caraDe = (a: number): Side => (mod(a) > 90 && mod(a) < 270 ? "back" : "front");
/**
 * Cuadro que toca a cierto ángulo. En los cuadros lo de enfrente se va hacia la izquierda, así que
 * se recorren al revés: si el dedo va a la derecha, el pecho también, como si lo agarraras.
 */
const cuadroDe = (a: number, n: number) => (n - (Math.round((mod(a) / 360) * n) % n)) % n;
/**
 * La estrella del aro va hacia donde mira el pecho, con 40° de ventaja para que también se asome
 * cuando la persona está quieta. Atrás se ve más chica y pasa por detrás de las piernas.
 */
const astroEn = (a: number): CSSProperties => {
  const r = ((a + 40) * Math.PI) / 180;
  const cerca = (1 + Math.cos(r)) / 2;
  return {
    transform: `translate(${(Math.sin(r) * 50).toFixed(2)}cqw, ${(Math.cos(r) * 50).toFixed(2)}cqh) scale(${(0.55 + 0.45 * cerca).toFixed(3)})`,
    opacity: Number((0.45 + 0.55 * cerca).toFixed(2)),
  };
};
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
  { front, back, id, alt, label, sizes, priority = false, initial = "front", phase = 0, hover = false, demo = false, primero = true, noShadow = false, firme = false, className, onSide, onUse },
  ref,
) {
  const entry = getGiro(id ?? giroId(front));
  const conCuadros = Boolean(entry && entry.n > 2);
  const rootRef = useRef<HTMLDivElement>(null);
  const planoRef = useRef<HTMLDivElement>(null);
  const lienzoRef = useRef<HTMLCanvasElement>(null);
  const astroRef = useRef<HTMLSpanElement>(null);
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
    /** Ángulo al que va. GSAP no da por arrancada una vuelta hasta el siguiente cuadro de pantalla. */
    meta: null as number | null,
    /** Cambia con cada orden: lo que quedó esperando de la anterior ya no cuenta. */
    turno: 0,
    /** Ya llegó de frente o de espalda y espera su foto para enfocarse. */
    parada: null as null | { foto: boolean },
    dormir: 0,
    /** Una vuelta que pidieron antes de que llegaran los cuadros: sale en cuanto estén. */
    alListo: null as null | (() => void),
    espera: 0,
    /** Ya dio su vuelta de presentación (o se la pidieron). */
    presentada: false,
    arrastre: null as null | { id: number; x: number; y: number; a: number; t: number; v: number; ancho: number; movio: boolean },
    /** El clic que sigue a un arrastre no cuenta. */
    ignorar: false,
    usado: false,
    encima: false,
  });

  // ── Fotos ─────────────────────────────────────────────────────────────────
  const fotoDe = (cara: Side) => planoRef.current?.querySelector<HTMLImageElement>(`[data-lado='${cara}'] img`) ?? null;
  const completa = (cara: Side) => Boolean(fotoDe(cara)?.complete && fotoDe(cara)?.naturalWidth);
  /** Se cumple cuando esa foto ya bajó y está abierta: se puede mostrar sin que parpadee. */
  const lista = async (cara: Side): Promise<boolean> => {
    const img = fotoDe(cara);
    if (!img) return false;
    img.loading = "eager";
    try {
      await img.decode();
      return true;
    } catch {
      return completa(cara);
    }
  };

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
    if (astroRef.current) Object.assign(astroRef.current.style, astroEn(s.a));
    const modo = root.dataset.modo;
    if (modo === "foto") return;
    if (modo === "plano" || !entry) {
      plano(s.a);
      return;
    }
    const ctx = lienzoRef.current?.getContext("2d");
    const mejor = s.banco?.at(cuadroDe(s.a, entry.n), s.dir === 1 ? -1 : 1, modo === "espera");
    if (!ctx || !mejor) return;
    if (mejor.i !== s.pintado) {
      s.pintado = mejor.i;
      ctx.clearRect(0, 0, entry.w, entry.h);
      ctx.drawImage(mejor.cuadro, 0, 0, entry.w, entry.h);
    }
    // La foto se quita hasta que ya hay un cuadro pintado: nunca se ve un hueco.
    if (modo === "espera") {
      if (planoRef.current) planoRef.current.style.opacity = "";
      root.dataset.modo = "cuadros";
    }
    if (s.parada) enfocar();
  };

  /** La foto toma el lugar del cuadro cuando los dos están listos y muestran lo mismo. */
  const enfocar = () => {
    const s = g.current;
    const root = rootRef.current;
    if (!root || !entry || !s.parada?.foto || s.pintado !== s.banco?.vecino(cuadroDe(s.a, entry.n))) return;
    s.parada = null;
    plano(s.a);
    root.dataset.modo = "foto";
  };

  /** Suelta las imágenes abiertas si nadie la mueve en un rato. */
  const dormir = (ms: number) => {
    const s = g.current;
    window.clearTimeout(s.dormir);
    s.dormir = window.setTimeout(() => s.banco?.rest(), ms);
  };

  /** Empieza a moverse: si ya hay cuadros, el canvas toma el lugar de la foto. */
  const soltar = () => {
    const s = g.current;
    const root = rootRef.current;
    if (!root) return;
    window.clearTimeout(s.dormir);
    window.clearTimeout(s.espera);
    s.alListo = null;
    s.parada = null;
    s.meta = null;
    s.turno++;
    s.tween?.kill();
    s.banco?.fija(null);
    if (root.dataset.modo === "cuadros") return;
    s.pintado = -1;
    root.dataset.modo = conCuadros && s.listo && !prefersReducedMotion() ? "espera" : "plano";
    pintar();
  };

  /** Ya paró: de frente o de espalda se enfoca la foto; en otro ángulo se queda el cuadro. */
  const parar = () => {
    const s = g.current;
    const root = rootRef.current;
    if (!root) return;
    const { turno } = s;
    const recta = Math.round(s.a / 180) * 180;
    s.meta = null;
    if (Math.abs(s.a - recta) < 0.6 || root.dataset.modo !== "cuadros") {
      s.a = recta;
      const cara = caraDe(recta);
      if (root.dataset.modo === "cuadros") {
        s.parada = { foto: false };
        void lista(cara).then((ok) => {
          if (!ok || s.turno !== turno || !s.parada) return;
          s.parada.foto = true;
          enfocar();
        });
        pintar();
      } else {
        const poner = () => {
          if (s.turno !== turno) return;
          plano(recta);
          root.dataset.modo = "foto";
        };
        if (completa(cara)) poner();
        else void lista(cara).then(poner);
      }
    }
    dormir(4000);
    const cara = caraDe(s.a);
    if (astroRef.current) Object.assign(astroRef.current.style, astroEn(s.a));
    setSide(cara);
    onSide?.(cara);
  };

  const ir = (to: number, duration: number, ease: string) => {
    const s = g.current;
    soltar();
    s.dir = to >= s.a ? 1 : -1;
    s.meta = to;
    if (prefersReducedMotion()) {
      s.a = to;
      parar();
      return;
    }
    if (conCuadros && s.listo && entry) s.banco?.fija(cuadroDe(to, entry.n));
    const arrancar = () => {
      s.tween = gsap.to(s, { a: to, duration, ease, onUpdate: pintar, onComplete: parar });
    };
    // Con dos fotos no se voltea hasta que estén las dos: a media vuelta no puede faltar una.
    if (rootRef.current?.dataset.modo === "plano" && !(completa("front") && completa("back"))) {
      const { turno } = s;
      void Promise.all([lista("front"), lista("back")]).then(() => {
        if (s.turno === turno) arrancar();
      });
      return;
    }
    void lista(caraDe(to));
    arrancar();
  };

  const voltear = (to?: Side): Side => {
    const s = g.current;
    const destino = s.meta ?? s.a;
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
    s.presentada = true;
    if (s.arrastre) return;
    if (prefersReducedMotion()) {
      if (to) voltear(to);
      return;
    }
    const vuelta = () => {
      const base = Math.round(s.a / 180) * 180;
      ir(base + (to && caraDe(base) !== to ? 540 : 360), conCuadros && s.listo ? 2.3 : 1.7, "power2.inOut");
    };
    // Acaba de pasar al frente y sus cuadros vienen en camino: se les espera un momento para que
    // la vuelta sea de verdad. Si la red está lenta, se voltea con sus fotos.
    if (conCuadros && !s.listo) {
      window.clearTimeout(s.espera);
      s.alListo = vuelta;
      let extra = 3;
      const limite = () => {
        // Si ya va a la mitad vale la pena otro ratito.
        if (extra-- > 0 && (s.banco?.avance ?? 0) >= 0.5) s.espera = window.setTimeout(limite, 700);
        else vuelta();
      };
      s.espera = window.setTimeout(limite, 2600);
      return;
    }
    vuelta();
  };

  useImperativeHandle(ref, () => ({
    turn: voltear,
    spin,
    visible: () => fotoDe(caraDe(g.current.a)),
  }));

  // ── Descarga: cuando ya casi se ve ────────────────────────────────────────
  useEffect(() => {
    const root = rootRef.current;
    const s = g.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    let vivo = true;
    let cercana = false;
    let espera: gsap.core.Tween | null = null;

    const presentar = () => {
      if (!demo || s.presentada || s.usado) return;
      s.presentada = true;
      espera = gsap.delayedCall(0.25 + phase * 0.16, () => {
        if (vivo && !s.usado && !s.encima) spin();
      });
    };
    const bajar = async () => {
      if (!conCuadros || !entry) return;
      const banco = (s.banco ??= new Cuadros(entry));
      banco.onOpen = () => {
        const modo = root.dataset.modo;
        if (modo === "espera" || (modo === "cuadros" && !s.tween?.isActive())) pintar();
      };
      try {
        // Primero la foto que se ve; los cuadros no le pueden quitar la red.
        await lista(caraDe(s.a));
        if (!vivo || !cercana) return;
        await banco.load();
      } catch {
        return;
      }
      if (!vivo || s.listo) return;
      s.listo = true;
      // Deja abiertos los primeros para que el arranque sea inmediato.
      banco.at(cuadroDe(s.a, entry.n), -1);
      dormir(8000);
      if (s.alListo) s.alListo();
      else if (root.dataset.vista === "si") presentar();
    };
    const cercania = new IntersectionObserver(
      ([e]) => {
        cercana = Boolean(e?.isIntersecting);
        root.toggleAttribute("data-quieta", !cercana);
        if (cercana) {
          setCerca(true);
          void bajar();
          return;
        }
        // Se fue de la vista (o en celular eligieron a otra): le deja la red a lo que sí se ve.
        s.banco?.pausa();
        window.clearTimeout(s.espera);
        s.alListo = null;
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
  }, [conCuadros, demo, entry, phase]);

  useEffect(() => {
    if (g.current.banco) g.current.banco.alFrente = primero;
  }, [primero, cerca]);

  useEffect(() => {
    const s = g.current;
    return () => {
      s.turno++;
      s.tween?.kill();
      window.clearTimeout(s.dormir);
      window.clearTimeout(s.espera);
      s.alListo = null;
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
      // Apretó y se salió sin girarla: ese clic ya no cuenta.
      if (s.arrastre && !s.arrastre.movio) s.arrastre = null;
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
    g.current.usado = true;
    onUse?.();
  };

  const down = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const s = g.current;
    s.ignorar = false;
    s.arrastre = { id: e.pointerId, x: e.clientX, y: e.clientY, a: s.a, t: e.timeStamp, v: 0, ancho: rootRef.current?.clientWidth || 300, movio: false };
  };

  const move = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const s = g.current;
    const d = s.arrastre;
    if (!d || d.id !== e.pointerId) return;
    // Soltó el botón afuera y el aviso nunca llegó.
    if (e.pointerType === "mouse" && !(e.buttons & 1)) return up(e);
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
    const plana = rootRef.current?.dataset.modo === "plano";
    if (plana) {
      const de = Math.round(d.a / 180) * 180;
      lanzada = clamp(lanzada, de - 180, de + 180);
      if (Math.abs(lanzada - de) > 50) lanzada = de + Math.sign(lanzada - de) * 180;
    }
    const cara = Math.round(lanzada / 180) * 180;
    const libre = !plana && conCuadros && Math.abs(v) < 0.2 && Math.abs(lanzada - cara) > 30;
    const meta = libre ? lanzada : cara;
    ir(meta, clamp(Math.abs(meta - s.a) / 230, 0.35, 1.5), "power3.out");
  };

  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    const paso = e.key === "ArrowRight" ? 45 : e.key === "ArrowLeft" ? -45 : 0;
    if (!paso) return;
    e.preventDefault();
    usar();
    const s = g.current;
    const base = Math.round((s.meta ?? s.a) / 45) * 45;
    // Sin cuadros solo hay dos caras: se va directo a la otra.
    ir(conCuadros && s.listo ? base + paso : Math.round(s.a / 180) * 180 + Math.sign(paso) * 180, 0.5, "power2.out");
  };

  /** Con teclado se puede quedar de perfil: al irse regresa a su lado, igual que con el mouse. */
  const blur = () => {
    const s = g.current;
    if (hover && !s.encima && !s.arrastre && window.matchMedia(FINE_POINTER).matches) voltear(initial);
  };

  const prop = entry ? entry.w / entry.h : 1;

  return (
    <div
      ref={rootRef}
      className={`${styles.giro} ${className ?? ""}`}
      data-modo="foto"
      data-side={side}
      data-cuadros={conCuadros ? "" : undefined}
      data-firme={firme ? "" : undefined}
      style={{ "--fase": `${phase}s`, "--prop": prop } as CSSProperties}
    >
      {noShadow ? null : <span className={styles.sombra} aria-hidden="true" />}
      {firme ? (
        <span className={styles.aro} aria-hidden="true">
          <span ref={astroRef} className={styles.astro} style={astroEn(initial === "front" ? 0 : 180)}>
            <Estrella />
          </span>
        </span>
      ) : null}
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
        onBlur={blur}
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
