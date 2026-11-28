/**
 * Trazos de viento del hero: ráfagas finas que cruzan la foto y algunas terminan en
 * remolino (como el icono de viento). Se calculan en píxeles del hero (viewBox 1:1),
 * así el grosor del trazo no se deforma en vertical ni en horizontal.
 *
 * Coordenadas: x, y normalizadas al ancho/alto del hero; el radio del remolino se
 * mide contra el lado menor para que siempre sea redondo.
 */

type Point = [number, number];

interface Curl {
  /** Centro normalizado. */
  c: Point;
  /** Radio inicial (fracción del lado menor). */
  r: number;
  /** Vueltas del remolino (≈ 0.8–0.9: se cierra sin repetirse). */
  turns: number;
  /** Radio final como fracción del inicial. */
  end: number;
}

export interface GustSpec {
  pts: Point[];
  curl?: Curl;
  /** Grosor del trazo en px. */
  width: number;
  /** Opacidad máxima. */
  opacity: number;
}

/** Ráfagas que se dibujan con el scroll (de arriba a abajo en el cuadro). */
export const SCROLL_GUSTS: readonly GustSpec[] = [
  // Ráfaga alta que termina en remolino: la principal.
  {
    pts: [
      [-0.04, 0.33],
      [0.1, 0.29],
      [0.24, 0.32],
      [0.38, 0.27],
    ],
    curl: { c: [0.5, 0.2], r: 0.075, turns: 0.9, end: 0.36 },
    width: 1.5,
    opacity: 0.95,
  },
  // Línea larga a media altura, sin remolino.
  {
    pts: [
      [-0.04, 0.5],
      [0.16, 0.45],
      [0.36, 0.49],
      [0.56, 0.42],
      [0.78, 0.45],
      [1.04, 0.38],
    ],
    width: 1.1,
    opacity: 0.75,
  },
  // Ráfaga baja que se enrolla a la derecha.
  {
    pts: [
      [0.1, 0.62],
      [0.3, 0.58],
      [0.5, 0.6],
      [0.68, 0.53],
    ],
    curl: { c: [0.78, 0.44], r: 0.06, turns: 0.85, end: 0.4 },
    width: 1.3,
    opacity: 0.85,
  },
  // Hebra fina arriba a la derecha.
  {
    pts: [
      [0.42, 0.14],
      [0.56, 0.11],
      [0.7, 0.13],
      [0.84, 0.09],
      [1.04, 0.07],
    ],
    width: 0.9,
    opacity: 0.6,
  },
];

/** Ráfaga que cruza una sola vez al llegar (entrada del hero). */
export const ENTRANCE_GUST: GustSpec = {
  pts: [
    [-0.04, 0.42],
    [0.14, 0.38],
    [0.3, 0.41],
    [0.46, 0.35],
  ],
  curl: { c: [0.58, 0.3], r: 0.06, turns: 0.8, end: 0.4 },
  width: 1.2,
  opacity: 0.8,
};

const f = (n: number) => (Math.round(n * 10) / 10).toString();

/** Puntos del remolino: empieza abajo del círculo y gira en sentido antihorario (en pantalla). */
function curlPoints(curl: Curl, w: number, h: number): Point[] {
  const m = Math.min(w, h);
  const cx = curl.c[0] * w;
  const cy = curl.c[1] * h;
  const r0 = curl.r * m;
  const steps = Math.max(6, Math.round(curl.turns * 14));
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const theta = Math.PI / 2 - t * curl.turns * Math.PI * 2;
    const r = r0 * (1 - (1 - curl.end) * t);
    pts.push([cx + Math.cos(theta) * r, cy + Math.sin(theta) * r]);
  }
  return pts;
}

/** Curva suave abierta (Catmull-Rom → Bézier) que pasa por todos los puntos. */
function smooth(pts: Point[]): string {
  if (pts.length < 2) return "";
  let d = `M${f(pts[0]![0])},${f(pts[0]![1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(i + 2, pts.length - 1)]!;
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
  }
  return d;
}

/** Trazo de una ráfaga en un hero de `w` × `h` px. */
export function gustPath(spec: GustSpec, w: number, h: number): string {
  const pts: Point[] = spec.pts.map(([x, y]) => [x * w, y * h]);
  if (spec.curl) pts.push(...curlPoints(spec.curl, w, h));
  return smooth(pts);
}
