import { Cuadros } from "@/components/giro/cuadros";
import { getGiro } from "@/lib/giros";

/**
 * El cielo de la escena del 002: un solo lienzo con la noche, las estelas (como en una foto de
 * larga exposición), la estrella que se prende, su órbita, el emblema 3D dando la vuelta y la
 * ventana en forma de estrella por la que se abre la foto de noche.
 *
 * Todo sale de `CieloEstado`: el scroll mueve los números y `pinta` los dibuja.
 */

/**
 * La estrella bordada de la Sudadera Órbita, calcada de la foto de noche (misma forma y
 * proporción en las dos). La ventana usa este trazo: por eso, al abrirse, es la de su pecho.
 */
export const STAR =
  "M659 455C645 440 630 437 610 434C570 428 530 420 512 410C498 402 500 388 505 375C520 335 550 275 577 225C550 262 525 302 500 330C475 365 450 395 420 408C385 420 330 428 285 433C262 436 255 445 235 459C250 457 262 455 275 455C310 454 345 455 368 463C390 472 392 490 385 512C372 555 345 605 321 650C350 605 385 550 425 510C455 482 480 465 510 460C555 452 600 455 640 452C650 451 652 457 659 455Z";
const STAR_W = 424;
const STAR_X = 447;
const STAR_Y = 437.5;
/** Radio libre alrededor del centro: con esto se sabe cuándo la ventana ya tapa la pantalla. */
const STAR_R = 46;

/** El giro completo del emblema 3D, en cuadros sueltos (public/media/giros/emblema). */
const EMBLEMA_3D = getGiro("emblema");
/** Lugar y ancho de la estrella dentro de cada cuadro. */
const CORE_X = 0.4736;
const CORE_Y = 0.508;
const STAR_IN_FRAME = 0.7795;

/** Ancho en px y luz de cada capa del filo de la ventana. */
const FILO: readonly [number, number][] = [
  [42, 0.014],
  [34, 0.018],
  [27, 0.022],
  [21, 0.028],
  [15, 0.038],
  [10, 0.055],
  [5, 0.12],
];

const NOCHE = "#0b0908";
const HUESO = "#efe8da";

export interface CieloEstado {
  /** 0 → 1: qué tan cerrada está la noche. */
  noche: number;
  /** Tamaño y luz de la estrella suelta. */
  estrella: number;
  giro: number;
  brillo: number;
  /** Cuánto se ha dibujado de la órbita (0 → 1) y su luz. */
  orbita: number;
  orbitaLuz: number;
  /** Largo de las estelas, su luz y cuánto han girado. */
  estelas: number;
  estelasLuz: number;
  estelasGiro: number;
  /** Cuadro del emblema 3D (0 → 40) y su presencia. */
  vuelta: number;
  tres: number;
  /** Tamaño de la ventana en veces la estrella (0 = cerrada). */
  ventana: number;
  ventanaGiro: number;
  filo: number;
  /** Polvo que lleva el viento: cuánto se ve, qué tan dorado es y cuánto lo ha movido el dedo. */
  polvo: number;
  dorado: number;
  viento: number;
}

export const cieloInicial = (): CieloEstado => ({
  noche: 0,
  estrella: 0,
  giro: -2.6,
  brillo: 0,
  orbita: 0,
  orbitaLuz: 1,
  estelas: 0,
  estelasLuz: 0,
  estelasGiro: 0,
  vuelta: 0,
  tres: 0,
  ventana: 0,
  ventanaGiro: 0,
  filo: 0,
  polvo: 0,
  dorado: 1,
  viento: 0,
});

export interface Cielo {
  /** Mide el lienzo. Solo al montar y al cambiar el tamaño: nunca al bajar. */
  mide: () => void;
  /** `abierta`: la ventana ya destapó todo y solo queda el polvo. */
  pinta: (s: CieloEstado, tiempo: number, abierta: boolean) => void;
  /** Pide los cuadros del emblema; hasta que llegan se ve la estrella plana. */
  carga: () => void;
  /** Ancho de la estrella en pantalla y dónde está su centro. */
  medida: () => { ancho: number; x: number; y: number; tope: number; marco: number };
  suelta: () => void;
}

/** Azar con semilla: las estelas salen iguales en cada visita. */
function azar(semilla: number) {
  let a = semilla;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

export function creaCielo(canvas: HTMLCanvasElement, vertical: boolean): Cielo {
  const ctx = canvas.getContext("2d");
  const star = new Path2D(STAR);
  const rnd = azar(2002);
  const cuantas = vertical ? 30 : 44;
  const arcos = Array.from({ length: cuantas }, (_, i) => {
    const t = (i + 0.4 + rnd() * 0.6) / cuantas;
    return { r: 0.1 + t * 0.98, a: rnd() * Math.PI * 2, l: 0.22 + rnd() * 0.75, luz: 0.2 + rnd() * rnd() * 0.72, ambar: rnd() < 0.24, w: (rnd() < 0.24 ? 1.8 : 1.1) * (vertical ? 1 : 1.25) };
  });

  const motas = Array.from({ length: vertical ? 26 : 54 }, () => ({ x: rnd(), y: rnd(), z: 0.25 + rnd() * rnd() * 0.75, f: rnd() * 6.28 }));

  // El resplandor se pinta una vez y después solo se copia.
  const halo = document.createElement("canvas");
  halo.width = halo.height = 256;
  const hx = halo.getContext("2d");
  if (hx) {
    const g = hx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255,240,214,0.85)");
    g.addColorStop(0.12, "rgba(255,228,184,0.46)");
    g.addColorStop(0.34, "rgba(244,196,130,0.16)");
    g.addColorStop(0.66, "rgba(240,182,103,0.045)");
    g.addColorStop(1, "rgba(240,182,103,0)");
    hx.fillStyle = g;
    hx.fillRect(0, 0, 256, 256);
  }

  let w = 0;
  let h = 0;
  let dpr = 1;
  let cx = 0;
  let cy = 0;
  let size = 0;
  let banco: Cuadros | null = null;
  let antes = 0;
  let ready = false;
  let gone = false;

  const mide = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    // Con 2 puntos por píxel se ve nítido; más allá solo gasta batería.
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4_600_000 / (w * h)));
    const W = Math.round(w * dpr);
    const H = Math.round(h * dpr);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    cx = w * 0.5;
    cy = h * (vertical ? 0.43 : 0.46);
    size = vertical ? Math.min(w * 0.84, h * 0.46) : Math.min(h * 0.6, w * 0.4);
  };

  const carga = () => {
    if (banco || !EMBLEMA_3D) return;
    banco = new Cuadros(EMBLEMA_3D);
    banco
      .load()
      .then(() => {
        // Abre los primeros desde ahora: al prenderse la estrella ya están listos.
        banco?.at(0, 1);
        if (!gone) ready = true;
      })
      .catch(() => {});
  };

  const escena = (ctx: CanvasRenderingContext2D, s: CieloEstado, t: number) => {
    if (s.noche > 0) {
      ctx.globalAlpha = s.noche;
      ctx.fillStyle = NOCHE;
      ctx.fillRect(0, 0, w, h);
    }

    // Estelas: el cielo entero gira alrededor de la estrella.
    if (s.estelasLuz > 0.01) {
      const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
      const base = s.estelasGiro + t * 0.035;
      ctx.lineCap = "round";
      for (const a of arcos) {
        const r = size * 0.42 + a.r * (far - size * 0.36);
        const from = a.a + base * (1.15 - a.r * 0.3);
        const len = 0.012 + a.l * s.estelas;
        ctx.globalAlpha = s.estelasLuz * a.luz;
        ctx.strokeStyle = a.ambar ? "#f0b667" : HUESO;
        ctx.lineWidth = a.w;
        ctx.beginPath();
        ctx.arc(cx, cy, r, from, from + len);
        ctx.stroke();
        // La punta que va adelante es la estrella que deja la estela.
        const hxp = cx + Math.cos(from + len) * r;
        const hyp = cy + Math.sin(from + len) * r;
        ctx.globalAlpha = Math.min(1, s.estelasLuz * (a.luz + 0.3));
        ctx.fillStyle = HUESO;
        ctx.beginPath();
        ctx.arc(hxp, hyp, a.w * 1.05, 0, 6.2832);
        ctx.fill();
      }
    }

    const twinkle = 1 + Math.sin(t * 2.1) * 0.07 + Math.sin(t * 5.3) * 0.03;
    if (s.brillo > 0.01) {
      const R = size * (0.78 + 0.5 * s.brillo) * twinkle;
      ctx.globalAlpha = Math.min(1, s.brillo);
      ctx.drawImage(halo, cx - R, cy - R, R * 2, R * 2);
      // Destello fino en cruz, como cuando una luz le pega al lente.
      const L = size * 0.92 * s.brillo * twinkle;
      ctx.globalAlpha = Math.min(1, s.brillo) * 0.5;
      ctx.drawImage(halo, cx - L, cy - size * 0.011, L * 2, size * 0.022);
    }

    // La órbita se dibuja sola y lleva una luz en la punta.
    if (s.orbita > 0.002 && s.orbitaLuz > 0.01) {
      const rx = size * 0.6;
      const ry = size * 0.215;
      const tilt = -0.32;
      const a0 = 2.5;
      const a1 = a0 + Math.PI * 2 * s.orbita;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.globalAlpha = s.orbitaLuz * 0.85;
      ctx.strokeStyle = HUESO;
      ctx.lineWidth = vertical ? 1.3 : 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, a0, a1);
      ctx.stroke();
      const px = Math.cos(a1) * rx;
      const py = Math.sin(a1) * ry;
      const g = size * 0.085;
      ctx.globalAlpha = s.orbitaLuz;
      ctx.drawImage(halo, px - g, py - g, g * 2, g * 2);
      ctx.fillStyle = "#fff6e4";
      ctx.beginPath();
      ctx.arc(px, py, vertical ? 2.6 : 3.4, 0, 6.2832);
      ctx.fill();
      ctx.restore();
    }

    const tres = ready ? s.tres : 0;
    const flat = s.estrella * (1 - tres);
    if (flat > 0.004) {
      const k = ((size * STAR_IN_FRAME) / STAR_W) * Math.min(1, s.estrella);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s.giro);
      ctx.scale(k, k);
      ctx.translate(-STAR_X, -STAR_Y);
      ctx.globalAlpha = Math.min(1, flat * 1.4);
      ctx.fillStyle = HUESO;
      ctx.fill(star);
      ctx.restore();
    }

    if (tres > 0.004 && banco && EMBLEMA_3D) {
      const vaiven = Math.sin(t * 0.9) * 0.7 * (s.ventana > 0 ? 0 : 1);
      const { n } = EMBLEMA_3D;
      const f = ((Math.round(s.vuelta + vaiven) % n) + n) % n;
      const cuadro = banco.at(f, s.vuelta >= antes ? 1 : -1);
      antes = s.vuelta;
      ctx.globalAlpha = tres;
      if (cuadro) ctx.drawImage(cuadro, cx - size * CORE_X, cy - size * CORE_Y, size, size);
    }

    // La estrella se vuelve ventana.
    if (s.ventana > 0) {
      const k = ((size * STAR_IN_FRAME) / STAR_W) * s.ventana;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s.ventanaGiro);
      ctx.scale(k, k);
      ctx.translate(-STAR_X, -STAR_Y);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "destination-out";
      ctx.fill(star);
      ctx.globalCompositeOperation = "source-over";
      if (s.filo > 0.01) {
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#ffdca6";
        // Resplandor en capas: de ancho y tenue a delgado y vivo.
        for (const [ancho, luz] of FILO) {
          ctx.globalAlpha = s.filo * luz;
          ctx.lineWidth = (ancho * (vertical ? 0.8 : 1.15)) / k;
          ctx.stroke(star);
        }
        ctx.strokeStyle = "#fff4e0";
        ctx.globalAlpha = s.filo;
        ctx.lineWidth = (vertical ? 1.3 : 1.7) / k;
        ctx.stroke(star);
      }
      ctx.restore();
    }
  };

  const pinta = (s: CieloEstado, t: number, abierta: boolean) => {
    if (!ctx || !w) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);
    if (!abierta) escena(ctx, s, t);

    // Polvo en la luz: lo mueven el viento y el dedo.
    if (s.polvo > 0.01) {
      for (const p of motas) {
        const x = (((p.x - t * 0.012 * (0.5 + p.z) - s.viento * p.z * 0.5) % 1) + 1) % 1;
        const y = (((p.y + Math.sin(t * 0.35 + p.f) * 0.025 - s.viento * p.z * 1.3) % 1) + 1) % 1;
        const r = (vertical ? 9 : 15) * p.z * (0.8 + 0.2 * s.dorado);
        ctx.globalAlpha = s.polvo * (0.3 + 0.7 * p.z) * (0.62 + 0.38 * Math.sin(t * 1.1 + p.f * 3)) * Math.min(1, x * 8, (1 - x) * 8);
        ctx.drawImage(halo, x * w - r, y * h - r, r * 2, r * 2);
      }
    }
    ctx.globalAlpha = 1;
  };

  return {
    mide,
    pinta,
    carga,
    medida: () => {
      const ancho = size * STAR_IN_FRAME;
      const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
      const k = ancho / STAR_W;
      return {
        ancho,
        x: cx,
        y: cy,
        // Veces que crece hasta destapar toda la pantalla…
        tope: (far / STAR_R / k) * 1.06,
        // …y hasta ser una ventana del tamaño del cuadro.
        marco: (Math.min(w * 1.5, h * 1.12) / ancho) * (vertical ? 1 : 1.05),
      };
    },
    suelta: () => {
      gone = true;
      banco?.destroy();
      banco = null;
    },
  };
}

