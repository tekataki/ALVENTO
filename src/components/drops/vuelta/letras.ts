import { gsap } from "@/lib/motion";

/**
 * Letras vivas: "espalda." y "volteamos.".
 *
 *  · El viento las mece un poco, una tras otra, de izquierda a derecha.
 *  · Con el mouse se levantan hacia ti y voltean a ver el puntero.
 *  · Si tocas una, se da la vuelta y contagia a las demás.
 *
 * La entrada y la salida las lleva la película en la capa de afuera ([data-letra]); aquí solo se
 * mueve la de adentro ([data-viva]), así nunca se pelean por el mismo transform.
 */
export interface Letras {
  /** Lee dónde está cada letra. Solo al montar y al cambiar el tamaño. */
  mide: () => void;
  /** Un cuadro. `presencia` va de 0 (quieta) a 1. */
  mueve: (tiempo: number, dt: number, presencia: number) => void;
  suelta: () => void;
}

interface Letra {
  el: HTMLElement;
  x: number;
  y: number;
  /** Cuánto está levantada y hacia dónde mira, con su velocidad (resortes). */
  z: number;
  vz: number;
  rx: number;
  ry: number;
  vuelta: { v: number };
}

const RIGIDEZ = 150;
const FRENO = 15;
const tope = (v: number, max: number) => Math.max(-max, Math.min(max, v));

export function animaLetras(palabra: HTMLElement): Letras {
  const letras: Letra[] = Array.from(palabra.querySelectorAll<HTMLElement>("[data-viva]"), (el) => ({ el, x: 0, y: 0, z: 0, vz: 0, rx: 0, ry: 0, vuelta: { v: 0 } }));
  let em = 100;
  let caja = { x: 0, y: 0 };
  let puntero: { x: number; y: number } | null = null;
  let quieta = false;

  const mide = () => {
    em = parseFloat(getComputedStyle(palabra).fontSize) || 100;
    for (const l of letras) {
      const p = l.el.parentElement!;
      l.x = p.offsetLeft + p.offsetWidth / 2;
      l.y = p.offsetTop + p.offsetHeight / 2;
    }
  };

  const alMover = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = palabra.getBoundingClientRect();
    caja = { x: r.left, y: r.top };
    const cerca = e.clientX > r.left - em && e.clientX < r.right + em && e.clientY > r.top - em && e.clientY < r.bottom + em;
    puntero = cerca ? { x: e.clientX - caja.x, y: e.clientY - caja.y } : null;
  };
  const alSalir = () => {
    puntero = null;
  };

  /** Se voltea la que tocaste y las demás la siguen, como fichas de dominó. */
  const alTocar = (e: MouseEvent) => {
    const r = palabra.getBoundingClientRect();
    const x = e.clientX - r.left;
    let toco = 0;
    letras.forEach((l, i) => {
      if (Math.abs(l.x - x) < Math.abs(letras[toco]!.x - x)) toco = i;
    });
    letras.forEach((l, i) => {
      gsap.killTweensOf(l.vuelta);
      const lado = i < toco ? -1 : 1;
      const fin = (Math.round(l.vuelta.v / 360) + lado) * 360;
      gsap.to(l.vuelta, { v: fin, duration: 1.05, delay: Math.abs(i - toco) * 0.055, ease: "back.out(1.3)" });
    });
  };

  const mueve = (t: number, dt: number, presencia: number) => {
    // Escondida o quieta no gasta nada.
    if (presencia < 0.01) {
      if (quieta) return;
      quieta = true;
      for (const l of letras) l.el.style.transform = "";
      return;
    }
    quieta = false;
    const h = Math.min(dt, 0.034);
    letras.forEach((l, i) => {
      let alza = 0;
      let mx = 0;
      let my = 0;
      if (puntero) {
        const dx = (puntero.x - l.x) / em;
        const dy = (puntero.y - l.y) / em;
        alza = Math.exp(-(dx * dx * 2.6 + dy * dy * 1.5));
        mx = tope(dx, 1) * alza;
        my = tope(dy, 1) * alza;
      }
      l.vz += ((alza - l.z) * RIGIDEZ - l.vz * FRENO) * h;
      l.z += l.vz * h;
      const k = 1 - Math.exp(-h * 9);
      l.rx += (-my * 20 - l.rx) * k;
      l.ry += (mx * 26 - l.ry) * k;

      // Dos ondas que no empatan: el viento nunca se repite igual.
      const onda = (Math.sin(t * 1.35 - i * 0.55) + 0.55 * Math.sin(t * 0.83 - i * 0.31 + 1.7)) * presencia;
      const y = -l.z * 0.075 * em + onda * 0.0085 * em;
      const giro = onda * 0.75;
      const escala = 1 + l.z * 0.085;
      l.el.style.transform = `perspective(${(em * 6).toFixed(0)}px) translate3d(0,${y.toFixed(2)}px,0) rotateX(${l.rx.toFixed(2)}deg) rotateY(${(l.ry + l.vuelta.v + onda * 2.2).toFixed(2)}deg) rotate(${giro.toFixed(2)}deg) scale(${escala.toFixed(4)})`;
    });
  };

  window.addEventListener("pointermove", alMover, { passive: true });
  document.documentElement.addEventListener("pointerleave", alSalir);
  palabra.addEventListener("click", alTocar);

  return {
    mide,
    mueve,
    suelta: () => {
      window.removeEventListener("pointermove", alMover);
      document.documentElement.removeEventListener("pointerleave", alSalir);
      palabra.removeEventListener("click", alTocar);
      for (const l of letras) {
        gsap.killTweensOf(l.vuelta);
        l.el.style.transform = "";
      }
    },
  };
}
