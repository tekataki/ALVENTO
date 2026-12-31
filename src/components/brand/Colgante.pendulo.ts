"use client";

import { useEffect, useRef, type RefObject } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";

export type Lado = "frente" | "reverso";

export interface Pendulo {
  /** Empujón al vaivén, en grados por segundo (positivo: hacia la izquierda). */
  empujar: (velocidad: number) => void;
  /**
   * Gira la etiqueta sobre su cordón, en medias vueltas (1 = el otro lado). Sin `segundos` la
   * lleva el resorte; con `segundos` da el paseo completo en ese tiempo.
   */
  girar: (mediasVueltas: number, segundos?: number) => void;
}

interface Opciones {
  /** La etiqueta también gira sobre su cordón (rotationY). Si otra animación la gira: false. */
  gira?: boolean;
  /** Se tocó sin arrastrar: -1 en la mitad izquierda, 1 en la derecha. Sin esto, se voltea. */
  onToque?: (mitad: -1 | 1) => void;
  /** Cambió el lado que queda de frente (al llegar, no en cada vuelta). */
  onLado?: (lado: Lado) => void;
  /** En cada cuadro, vaivén y giro en grados: para lo que los acompaña (la sombra en la pared). */
  onCuadro?: (vaiven: number, giro: number) => void;
}

const GRADOS = 180 / Math.PI;
const PASO = 1 / 120;
/** Vaivén: un ciclo dura unos 2 s, como algo que pesa. */
const W = 3.05;
/** Giro sobre el cordón. */
const WG = 5.4;
const CONTROLES = "input, textarea, select, button, a, label";
const tope = (v: number, max: number) => Math.max(-max, Math.min(max, v));

const NADA: Pendulo = { empujar: () => {}, girar: () => {} };

/**
 * Física de una etiqueta que cuelga: péndulo amortiguado (gira en su clavo) y resorte de
 * torsión (gira sobre su cordón). Se mece sola, la mueve el puntero al pasar, se puede jalar o
 * aventar con el mouse o el dedo y se voltea al tocarla. Corre en el ticker de GSAP, sin
 * estado de React por cuadro, y se duerme fuera de pantalla.
 *
 * `hang` gira con `transform-origin: 50% var(--clavo)`; `tag` es la etiqueta. Mientras el foco
 * está adentro (alguien escribe su correo) se queda quieta. Con movimiento reducido solo
 * cambia de lado.
 */
export function usePendulo(hangRef: RefObject<HTMLElement | null>, tagRef: RefObject<HTMLElement | null>, opciones: Opciones = {}): RefObject<Pendulo> {
  const mando = useRef<Pendulo>(NADA);
  const avisos = useRef(opciones);
  const gira = opciones.gira !== false;

  useEffect(() => {
    avisos.current = opciones;
  });

  useEffect(() => {
    const hang = hangRef.current;
    const tag = tagRef.current;
    if (!hang || !tag) return;
    const zona = hang.closest<HTMLElement>("section") ?? hang;
    const quieto = prefersReducedMotion();
    /** Se preparan hasta que se ve: GSAP saca de su lugar a lo que está escondido para medirlo. */
    let manos: { vaiven: (v: number) => void; giro: (v: number) => void } | null = null;
    const mueveA = () =>
      (manos ??= {
        vaiven: gsap.quickSetter(hang, "rotation", "deg") as (v: number) => void,
        giro: gsap.quickSetter(tag, "rotationY", "deg") as (v: number) => void,
      });

    /** Hasta dónde llega el vaivén. En celular la etiqueta casi llena la pantalla: se mueve menos. */
    const mide = () => (tag.offsetWidth > window.innerWidth * 0.6 ? 17 : 34);
    let limite = mide();
    let a = 0;
    let w = 0;
    let g = 0;
    let wg = 0;
    const meta = { v: 0, fin: 0 };
    let inclina = 0;
    let lado: Lado = "frente";
    let calma = false;
    let visible = false;
    let corre = false;
    let estreno = true;
    let reloj = Math.random() * 20;
    let resto = 0;
    let paseo: gsap.core.Tween | null = null;
    let toma: { id: number; x: number; y: number; t: number; base: number; meta: number; jala: boolean; vx: number } | null = null;
    const ultimo = { x: 0, y: 0, t: 0 };

    const avisaLado = () => {
      const nuevo: Lado = Math.cos(meta.fin / GRADOS) >= 0 ? "frente" : "reverso";
      if (nuevo === lado || Math.abs(meta.fin - g) >= 90) return;
      lado = nuevo;
      avisos.current.onLado?.(nuevo);
    };

    const paso = (h: number) => {
      if (toma?.jala) {
        w += (720 * (toma.meta - a) - 46 * w) * h;
      } else {
        const aire = calma ? 0 : (9 * Math.sin(reloj * 0.85) + 5 * Math.sin(reloj * 0.41 + 1.3)) * (limite < 20 ? 0.55 : 1);
        // Pasando el límite el cordón ya no da: la regresa.
        const pasada = a - tope(a, limite);
        w += (aire - W * W * a - 70 * pasada - 2 * (calma ? 0.75 : 0.11) * W * w) * h;
        w = tope(w, limite * W);
      }
      a += w * h;
      if (!gira) return;
      const torsion = calma ? 0 : inclina + tope(-w * 0.09, 20);
      wg += (WG * WG * (meta.v + torsion - g) - 2 * (calma ? 0.8 : 0.42) * WG * wg) * h;
      g += wg * h;
    };

    const tick = (_: number, ms: number) => {
      const dt = Math.min(ms, 50) / 1000;
      reloj += dt;
      resto += dt;
      while (resto >= PASO) {
        paso(PASO);
        resto -= PASO;
      }
      if (calma && !toma && !paseo?.isActive() && Math.abs(a) < 0.05 && Math.abs(w) < 0.3 && Math.abs(meta.v - g) < 0.1 && Math.abs(wg) < 0.4) {
        a = w = wg = 0;
        g = meta.v;
        frena();
      }
      const { vaiven, giro } = mueveA();
      vaiven(a);
      if (gira) {
        giro(g);
        avisaLado();
      }
      avisos.current.onCuadro?.(a, g);
    };

    function frena() {
      if (!corre) return;
      corre = false;
      gsap.ticker.remove(tick);
    }
    const arranca = () => {
      if (corre || !visible || quieto) return;
      corre = true;
      gsap.ticker.add(tick);
    };

    const girar = (medias: number, segundos?: number) => {
      meta.fin += 180 * medias;
      paseo?.kill();
      if (quieto || !visible) {
        meta.v = g = meta.fin;
        wg = 0;
        if (!quieto) mueveA().giro(g);
        avisaLado();
        return;
      }
      if (segundos) paseo = gsap.to(meta, { v: meta.fin, duration: segundos, ease: "alvento-in-out" });
      else meta.v = meta.fin;
      arranca();
    };
    const empujar = (velocidad: number) => {
      w = tope(w + velocidad * (limite < 20 ? 0.6 : 1), limite * W);
      arranca();
    };
    mando.current = { empujar, girar };

    // ── Puntero ───────────────────────────────────────────────────────────────
    /** Centro del clavo: no se mueve aunque la etiqueta gire. */
    const clavo = () => {
      const r = (hang.querySelector("[data-clavo]") ?? hang).getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };
    const angulo = (x: number, y: number) => {
      const c = clavo();
      return -Math.atan2(x - c.x, Math.max(40, y - c.y)) * GRADOS;
    };

    const baja = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest(CONTROLES)) return;
      toma = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, base: a - angulo(e.clientX, e.clientY), meta: a, jala: false, vx: 0 };
    };

    const mueve = (e: PointerEvent) => {
      const dt = Math.max(1, e.timeStamp - ultimo.t) / 1000;
      const vx = dt < 0.12 ? (e.clientX - ultimo.x) / dt : 0;
      const desde = { x: dt < 0.12 ? ultimo.x : e.clientX, y: dt < 0.12 ? ultimo.y : e.clientY };
      ultimo.x = e.clientX;
      ultimo.y = e.clientY;
      ultimo.t = e.timeStamp;
      if (quieto) return;

      if (toma && toma.id === e.pointerId) {
        toma.vx += (vx - toma.vx) * 0.45;
        const dx = e.clientX - toma.x;
        if (!toma.jala && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(e.clientY - toma.y)) {
          toma.jala = true;
          tag.setPointerCapture?.(toma.id);
          tag.dataset.jala = "";
        }
        if (toma.jala) {
          toma.meta = tope(toma.base + angulo(e.clientX, e.clientY), limite);
          arranca();
        }
        return;
      }
      if (e.pointerType === "touch" || calma) return;

      // Al pasar, el puntero se la lleva tantito (aunque vaya tan rápido que casi no la toque).
      const r = tag.getBoundingClientRect();
      const cruza = Math.max(desde.x, e.clientX) > r.left && Math.min(desde.x, e.clientX) < r.right && Math.max(desde.y, e.clientY) > r.top && Math.min(desde.y, e.clientY) < r.bottom;
      if (!cruza) {
        inclina = 0;
        return;
      }
      if ((e.target as Element).closest?.(CONTROLES)) {
        inclina = 0;
        return;
      }
      const brazo = Math.max(140, e.clientY - clavo().y);
      const lleva = tope((-vx / brazo) * GRADOS * 0.42, limite * 1.7);
      if (Math.abs(lleva) > 4) w += (lleva - w) * Math.min(0.5, dt * 14);
      inclina = tope(((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 13, 15);
    };

    const suelta = (e: PointerEvent) => {
      if (!toma || toma.id !== e.pointerId) return;
      const fue = toma;
      toma = null;
      delete tag.dataset.jala;
      if (fue.jala) {
        // Un jalón fuerte la deja dando la vuelta completa sobre su cordón.
        if (gira && e.type === "pointerup" && Math.abs(fue.vx) > 1000) girar(fue.vx > 0 ? 2 : -2);
        return;
      }
      if (e.type !== "pointerup" || e.timeStamp - fue.t > 600 || Math.hypot(e.clientX - fue.x, e.clientY - fue.y) > 9) return;
      const r = tag.getBoundingClientRect();
      const mitad = e.clientX < r.left + r.width / 2 ? -1 : 1;
      if (!quieto) empujar(mitad * 34);
      if (avisos.current.onToque) avisos.current.onToque(mitad);
      else if (gira) girar(mitad);
    };
    const sale = () => {
      inclina = 0;
    };

    // ── Calma mientras alguien escribe ────────────────────────────────────────
    const entraFoco = () => {
      calma = true;
      inclina = 0;
      arranca();
    };
    /** Con el registro a medias se queda quieta: el botón no se mueve cuando vas a tocarlo. */
    const aMedias = () => Array.from(tag.querySelectorAll<HTMLInputElement>("form input")).some((i) => (i.type === "checkbox" ? i.checked : i.value !== ""));
    const saleFoco = (e: FocusEvent) => {
      if (tag.contains(e.relatedTarget as Node | null) || aMedias()) return;
      calma = false;
      arranca();
    };

    const vigia = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        limite = mide();
        if (!visible) {
          frena();
          return;
        }
        if (quieto) return;
        // Al aparecer viene meciéndose, como recién colgada.
        if (estreno) {
          estreno = false;
          a = limite * -0.22;
        } else w += 16;
        arranca();
      },
      { rootMargin: "60px" },
    );
    vigia.observe(hang);

    tag.addEventListener("pointerdown", baja);
    zona.addEventListener("pointermove", mueve, { passive: true });
    zona.addEventListener("pointerleave", sale);
    window.addEventListener("pointerup", suelta);
    window.addEventListener("pointercancel", suelta);
    tag.addEventListener("focusin", entraFoco);
    tag.addEventListener("focusout", saleFoco);

    return () => {
      mando.current = NADA;
      frena();
      paseo?.kill();
      vigia.disconnect();
      tag.removeEventListener("pointerdown", baja);
      zona.removeEventListener("pointermove", mueve);
      zona.removeEventListener("pointerleave", sale);
      window.removeEventListener("pointerup", suelta);
      window.removeEventListener("pointercancel", suelta);
      tag.removeEventListener("focusin", entraFoco);
      tag.removeEventListener("focusout", saleFoco);
      if (manos) gsap.set(gira ? [hang, tag] : hang, { clearProps: "transform" });
    };
  }, [hangRef, tagRef, gira]);

  return mando;
}
