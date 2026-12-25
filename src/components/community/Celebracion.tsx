"use client";

import { EMBLEMA } from "@/data/marca.generated";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import styles from "./Celebracion.module.css";

/** Momentos de la animación, en segundos. */
const SALE = 0.1;
const GOLPE = 0.92;
const REGRESA = 1.4;
const FIN = 1.85;
/** Ángulo donde nace la órbita: a la izquierda, por detrás. */
const SALIDA = -2.6;

const HUESO = "255, 248, 234";
const AMBAR = "240, 182, 103";

/** Cierra la celebración que siga en pantalla (solo hay una a la vez). */
let cierra: (() => void) | null = null;

/** Lienzo chico con un destello redondo o la estrella de la marca: se pinta una vez y se copia. */
function sello(lado: number, pinta: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = lado;
  const c = lienzo.getContext("2d");
  if (c) pinta(c);
  return lienzo;
}

const destello = (rgb: string) =>
  sello(128, (c) => {
    const luz = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    luz.addColorStop(0, `rgba(${HUESO}, 1)`);
    luz.addColorStop(0.16, `rgba(${rgb}, 0.85)`);
    luz.addColorStop(0.45, `rgba(${rgb}, 0.22)`);
    luz.addColorStop(1, `rgba(${rgb}, 0)`);
    c.fillStyle = luz;
    c.fillRect(0, 0, 128, 128);
  });

const estrella = (rgb: string) =>
  sello(96, (c) => {
    c.fillStyle = `rgb(${rgb})`;
    c.translate(48, 48);
    c.scale(0.1, 0.1);
    c.translate(-455, -430);
    c.fill(new Path2D(EMBLEMA.star));
  });

/**
 * El momento del descuento: la cifra hecha de luz sube de 0 a `percent` mientras una órbita la
 * rodea (pasa por detrás y por delante), revienta en estrellas y regresa a `origin`, que es
 * quien recibe el código. Dura 1.85 s, no estorba (sin eventos de puntero) y se quita sola.
 *
 * Se llama desde cualquier lado; también con el carrito abierto, porque va en la capa superior:
 *   void celebrar(promo.percent, boton);
 *
 * La promesa se cumple cuando la luz llega a `origin`. Con movimiento reducido: un fundido.
 */
export function celebrar(percent: number, origin?: Element | null): Promise<void> {
  if (typeof window === "undefined" || !Number.isFinite(percent) || percent <= 0) return Promise.resolve();
  cierra?.();

  const capa = document.createElement("div");
  capa.className = styles.capa!;
  capa.setAttribute("aria-hidden", "true");
  capa.dataset.testid = "celebracion";
  capa.innerHTML = `<div class="${styles.velo}"></div><canvas class="${styles.lienzo}"></canvas><div class="${styles.luz}"></div><p class="${styles.cifra}"><span></span>&nbsp;%</p><canvas class="${styles.lienzo}"></canvas>`;
  const [velo, , luz, cifra] = Array.from(capa.children) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
  const [atras, delante] = Array.from(capa.querySelectorAll("canvas")) as [HTMLCanvasElement, HTMLCanvasElement];
  const numero = cifra.querySelector("span")!;
  // Se mide con la cifra completa; ya en marcha arranca en cero.
  numero.textContent = String(percent);

  // La capa superior del navegador queda arriba de todo, incluso del carrito abierto.
  const encima = typeof capa.showPopover === "function";
  if (encima) capa.popover = "manual";
  const dialogos = document.querySelectorAll<HTMLElement>("dialog[open]");
  (encima ? document.body : (dialogos[dialogos.length - 1] ?? document.body)).appendChild(capa);
  if (encima) capa.showPopover();

  return new Promise((resolve) => {
    let tl: gsap.core.Timeline | null = null;
    let listo = false;
    const llega = () => {
      if (listo) return;
      listo = true;
      resolve();
    };
    const quita = () => {
      tl?.kill();
      window.clearTimeout(seguro);
      capa.remove();
      if (cierra === quita) cierra = null;
      llega();
    };
    const seguro = window.setTimeout(quita, 5000);
    cierra = quita;

    if (prefersReducedMotion()) {
      velo.style.opacity = luz.style.opacity = "1";
      tl = gsap
        .timeline({ onComplete: quita })
        .fromTo(capa, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "none" })
        .to(capa, { opacity: 0, duration: 0.35, ease: "none" }, 1.2);
      return;
    }

    const ancho = window.innerWidth;
    const alto = window.innerHeight;
    const chico = ancho < 700;
    const escala = Math.min(window.devicePixelRatio || 1, chico ? 1.6 : 1.25);
    const cx = ancho / 2;
    const cy = alto * 0.47;
    const caja = cifra.getBoundingClientRect();
    const rx = Math.min(ancho * (chico ? 0.475 : 0.46), caja.width * 0.62);
    const ry = rx * (chico ? 0.4 : 0.27);
    const ladeo = -0.24;
    const desde = origin?.getBoundingClientRect();
    const visto = desde && desde.width > 0 && desde.bottom > 0 && desde.top < alto;
    const ox = visto ? desde.left + desde.width / 2 : cx;
    const oy = visto ? Math.max(40, Math.min(alto - 40, desde.top + desde.height / 2)) : cy;

    const planos = [atras, delante].map((lienzo) => {
      lienzo.width = Math.round(ancho * escala);
      lienzo.height = Math.round(alto * escala);
      return lienzo.getContext("2d");
    });
    const brillo = { hueso: destello(HUESO), ambar: destello(AMBAR) };
    const astro = { hueso: estrella(HUESO), ambar: estrella(AMBAR) };

    const chispas = Array.from({ length: chico ? 52 : 110 }, (_, i) => {
      const rumbo = (i / (chico ? 52 : 110)) * Math.PI * 2 + Math.random() * 0.5;
      const fuerza = (0.55 + Math.random() * 1.35) * Math.min(Math.max(ancho, 620), alto * 1.25);
      return {
        x: cx + Math.cos(rumbo) * caja.width * 0.3 * Math.random(),
        y: cy + Math.sin(rumbo) * caja.height * 0.3 * Math.random(),
        vx: Math.cos(rumbo) * fuerza * 1.45,
        vy: Math.sin(rumbo) * fuerza,
        vida: 0.55 + Math.random() * 0.38,
        lado: (chico ? 9 : 13) + Math.random() ** 2 * (chico ? 24 : 40),
        giro: Math.random() * 6,
        vueltas: (Math.random() - 0.5) * 9,
        dibujo: i % 3 ? astro.hueso : astro.ambar,
      };
    });

    const punto = (ang: number) => {
      const x = Math.cos(ang) * rx;
      const y = Math.sin(ang) * ry;
      return { x: cx + x * Math.cos(ladeo) - y * Math.sin(ladeo), y: cy + x * Math.sin(ladeo) + y * Math.cos(ladeo), z: Math.sin(ang) };
    };

    const orbita = { ang: SALIDA, luz: 0 };
    const cuenta = { n: 0 };
    let escrito = -1;

    const dibuja = () => {
      const t = tl?.time() ?? 0;
      const n = Math.round(cuenta.n);
      if (n !== escrito) {
        escrito = n;
        numero.textContent = String(n);
      }
      for (const c of planos) {
        if (!c) continue;
        c.setTransform(escala, 0, 0, escala, 0, 0);
        c.clearRect(0, 0, ancho, alto);
        c.globalCompositeOperation = "lighter";
        c.lineCap = "round";
      }
      const [detras, frente] = planos;
      if (!detras || !frente) return;

      // La chispa sale del botón y llega al centro.
      if (visto && t < 0.34) {
        const p = Math.min(1, t / 0.32);
        const avance = 1 - (1 - p) ** 2;
        for (let i = 0; i < 12; i++) {
          const q = Math.max(0, avance - i * 0.035);
          const x = ox + (cx - ox) * q;
          const y = oy + (cy - oy) * q - Math.sin(q * Math.PI) * alto * 0.08;
          const l = (chico ? 90 : 150) * (1 - i / 12) * (1 - p * 0.4);
          frente.globalAlpha = (1 - i / 12) * (1 - p) ** 0.4;
          frente.drawImage(brillo.ambar, x - l / 2, y - l / 2, l, l);
        }
      }

      // Órbita: el aro que ya recorrió, más la cometa que va adelante.
      if (orbita.luz > 0.01) {
        const inicio = Math.max(SALIDA, orbita.ang - Math.PI * 2);
        const grueso = chico ? 0.85 : 1.4;
        for (const [c, delFrente] of [
          [detras, false],
          [frente, true],
        ] as const) {
          c.globalAlpha = orbita.luz;
          c.strokeStyle = `rgba(${AMBAR}, ${delFrente ? 0.6 : 0.36})`;
          c.lineWidth = (delFrente ? 1.7 : 1) * grueso;
          c.beginPath();
          let trazando = false;
          for (let i = 0; i <= 90; i++) {
            const p = punto(inicio + ((orbita.ang - inicio) * i) / 90);
            if (p.z >= 0 !== delFrente) trazando = false;
            else if (trazando) c.lineTo(p.x, p.y);
            else {
              c.moveTo(p.x, p.y);
              trazando = true;
            }
          }
          c.stroke();
          // La cola se pinta opaca, para que los tramos no se noten al encimarse.
          c.globalCompositeOperation = "source-over";
        }
        const largo = Math.min(2.3, orbita.ang - SALIDA);
        for (let i = 0; i < 46; i++) {
          const cola = (i + 1) / 46;
          const p = punto(orbita.ang - largo * (1 - i / 46));
          const q = punto(orbita.ang - largo * (1 - (i + 1.3) / 46));
          const c = p.z > 0 ? frente : detras;
          const k = cola * cola;
          c.strokeStyle = `rgb(${Math.round(150 + 105 * k)}, ${Math.round(108 + 140 * k)}, ${Math.round(58 + 176 * k)})`;
          c.lineWidth = (0.9 + 8.5 * cola ** 3) * (0.6 + 0.4 * ((p.z + 1) / 2)) * grueso;
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.lineTo(q.x, q.y);
          c.stroke();
        }
        detras.globalCompositeOperation = frente.globalCompositeOperation = "lighter";
        const punta = punto(orbita.ang);
        const c = punta.z > 0 ? frente : detras;
        const l = (chico ? 86 : 170) * (0.6 + 0.4 * ((punta.z + 1) / 2));
        c.globalAlpha = orbita.luz;
        c.drawImage(brillo.hueso, punta.x - l / 2, punta.y - l / 2, l, l);
      }

      // Estrellas.
      const e = t - GOLPE;
      if (e > 0) {
        for (const s of chispas) {
          const p = e / s.vida;
          if (p >= 1) continue;
          const viaje = (1 - Math.exp(-3.4 * e)) / 3.4;
          const x = s.x + s.vx * viaje;
          const y = s.y + s.vy * viaje + alto * 0.32 * e * e;
          const l = s.lado * Math.min(1, p * 9) * (1 - p * p);
          const titila = 0.55 + 0.45 * Math.cos(e * 22 + s.giro * 3);
          frente.globalAlpha = (1 - p) ** 0.6;
          frente.drawImage(brillo.ambar, x - l * 1.1, y - l * 1.1, l * 2.2, l * 2.2);
          frente.globalAlpha = (1 - p * p) * titila;
          frente.save();
          frente.translate(x, y);
          frente.rotate(s.giro + s.vueltas * e);
          frente.drawImage(s.dibujo, -l, -l, l * 2, l * 2);
          frente.restore();
        }
        // Onda del golpe, sobre el mismo plano de la órbita.
        const onda = Math.min(1, e / 0.55);
        if (onda < 1) {
          frente.globalAlpha = (1 - onda) ** 1.6;
          frente.strokeStyle = `rgba(${HUESO}, 0.9)`;
          frente.lineWidth = (1 - onda) * (chico ? 7 : 13) + 0.5;
          frente.beginPath();
          frente.ellipse(cx, cy, rx * (0.7 + onda * 1.1), ry * (0.7 + onda * 1.1), ladeo, 0, Math.PI * 2);
          frente.stroke();
        }
      }
    };

    tl = gsap
      .timeline({ onUpdate: dibuja, onComplete: quita })
      .fromTo(velo, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none" }, 0)
      .fromTo(luz, { opacity: 0, scale: 0.25 }, { opacity: 0.8, scale: 0.85, duration: 0.75, ease: "power2.out" }, SALE)
      .fromTo(cifra, { opacity: 0, scale: 0.42, rotation: -5 }, { opacity: 1, scale: 0.94, rotation: 0, duration: 0.5, ease: "alvento-wind" }, SALE)
      .fromTo(cuenta, { n: 0 }, { n: percent, duration: GOLPE - SALE - 0.06, ease: "power1.inOut" }, SALE + 0.04)
      .to(orbita, { luz: 1, duration: 0.2, ease: "none" }, SALE)
      .to(orbita, { ang: 11.2, duration: REGRESA + 0.12 - SALE, ease: "power2.inOut" }, SALE)
      // El golpe: la cifra completa.
      .to(cifra, { keyframes: { scale: [0.94, 1.12, 1] }, duration: 0.46, ease: "power2.out" }, GOLPE)
      .to(luz, { keyframes: { scale: [0.85, 1.5, 1.15], opacity: [0.8, 1, 0.65] }, duration: 0.46, ease: "power2.out" }, GOLPE)
      // Regresa a donde nació.
      .to(orbita, { luz: 0, duration: 0.24, ease: "none" }, REGRESA)
      .to(luz, { opacity: 0, scale: visto ? 0.2 : 1.5, x: ox - cx, y: oy - cy, duration: FIN - REGRESA, ease: "power2.in" }, REGRESA)
      .to(cifra, { x: ox - cx, y: oy - cy, scale: visto ? 0.12 : 1.3, duration: FIN - REGRESA, ease: "power3.in" }, REGRESA)
      .to(cifra, { opacity: 0, duration: 0.14, ease: "none" }, FIN - 0.14)
      .to(velo, { opacity: 0, duration: FIN - REGRESA, ease: "power1.in" }, REGRESA)
      .call(llega, undefined, FIN - 0.08);
  });
}
