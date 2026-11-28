/**
 * Geometría de la intro. Todo parte de un único origen: el centro del viewport,
 * que es también el centro del wordmark, el origen de la onda y el punto desde
 * donde se calcula la salida de la hoja.
 */

export interface Origin {
  cx: number;
  cy: number;
  /** Distancia del centro a cualquier esquina. */
  corner: number;
}

export function originOf(width: number, height: number): Origin {
  const cx = width / 2;
  const cy = height / 2;
  return { cx, cy, corner: Math.hypot(cx, cy) };
}

/** Irregularidad de la onda (1 ± ~14 %): el radio mínimo es 0.86·r. */
export function waveFactor(theta: number, phase: number): number {
  return 1 + 0.07 * Math.sin(3 * theta + phase * 2.1) + 0.045 * Math.sin(5 * theta - phase * 1.3) + 0.025 * Math.sin(8 * theta + phase);
}

/** Radio final que garantiza cubrir las cuatro esquinas, también en vertical. */
export function waveReach(origin: Origin): number {
  return (origin.corner / 0.86) * 1.04;
}

const f = (n: number) => (Math.round(n * 10) / 10).toString();

/** Curva cerrada suave (Catmull-Rom → Bézier) con forma de ráfaga. */
export function wavePath(o: Origin, radius: number, phase: number, points = 14): string {
  const r = Math.max(radius, 0.01);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < points; i++) {
    const t = (i / points) * Math.PI * 2;
    const k = waveFactor(t, phase);
    pts.push([o.cx + Math.cos(t) * r * k, o.cy + Math.sin(t) * r * k]);
  }
  let d = `M${f(pts[0]![0])},${f(pts[0]![1])}`;
  for (let i = 0; i < points; i++) {
    const p0 = pts[(i - 1 + points) % points]!;
    const p1 = pts[i]!;
    const p2 = pts[(i + 1) % points]!;
    const p3 = pts[(i + 2) % points]!;
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
  }
  return `${d}Z`;
}

/** Trazo abierto que sigue el frente de la onda entre dos ángulos (radianes). */
export function frontStroke(o: Origin, radius: number, phase: number, from: number, to: number, steps = 10): string {
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = from + ((to - from) * i) / steps;
    const r = radius * waveFactor(t, phase);
    const x = o.cx + Math.cos(t) * r;
    const y = o.cy + Math.sin(t) * r;
    d += `${i === 0 ? "M" : "L"}${f(x)},${f(y)}`;
  }
  return d;
}

/** Punto del frente de la onda en un ángulo, recortado al interior del cuadro. */
export function frontPoint(o: Origin, radius: number, phase: number, theta: number, margin = 28): { x: number; y: number } {
  const r = radius * waveFactor(theta, phase);
  const x = o.cx + Math.cos(theta) * r;
  const y = o.cy + Math.sin(theta) * r;
  return {
    x: Math.min(Math.max(x, margin), o.cx * 2 - margin),
    y: Math.min(Math.max(y, margin), o.cy * 2 - margin),
  };
}

/** Silueta propia de la hoja (apunta a +x). Dos estados: plana y flexionada por el viento. */
export const LEAF = "M-22,1 C-15,-9 2,-12.5 22,-1 C9,6.5 -6,9.5 -22,1 Z";
export const LEAF_FLEX = "M-22,1 C-12,-6 5,-15 19.5,-10 C11,1.5 -5,8.5 -22,1 Z";
export const LEAF_RIB = "M-20,1 C-8,-0.5 6,-1.5 17,-1.5";
