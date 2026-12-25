import type { GiroEntry } from "@/lib/giros";
import { asset } from "@/lib/site";

/**
 * Banco de cuadros de una vuelta. Los archivos (chiquitos) se quedan comprimidos en memoria y
 * solo se abren los cercanos al ángulo actual: así un celular no carga 48 imágenes abiertas
 * por prenda. Si un cuadro todavía no llega, se pinta el más cercano que ya esté.
 */
const ABIERTOS = 16;
const A_LA_VEZ = 6;

/** 1×1 con transparencia: si el navegador lo abre, puede leer los cuadros en AVIF. */
const AVIF =
  "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=";
let avif: Promise<boolean> | null = null;
function soportaAvif(): Promise<boolean> {
  avif ??= new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.width === 2);
    img.onerror = () => resolve(false);
    img.src = AVIF;
  });
  return avif;
}

type Cuadro = ImageBitmap | HTMLImageElement;

async function abrir(blob: Blob): Promise<Cuadro> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(blob);
    } catch {
      // Hay navegadores que abren AVIF en una imagen pero no aquí: se intenta de la otra forma.
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const cerrar = (c: Cuadro) => {
  if ("close" in c) c.close();
};

export class Cuadros {
  private readonly blobs: Array<Blob | null>;
  private readonly abiertos = new Map<number, Cuadro>();
  private readonly abriendo = new Set<number>();
  private carga: Promise<void> | null = null;
  private cancel = new AbortController();
  /** Avisa que hay un cuadro nuevo por si conviene repintar. */
  onOpen: ((i: number) => void) | null = null;

  constructor(private readonly giro: GiroEntry) {
    this.blobs = Array.from({ length: giro.n }, () => null);
  }

  /** Baja primero 1 de cada 4, luego los de en medio. Se cumple cuando ya se puede girar. */
  load(): Promise<void> {
    if (this.carga) return this.carga;
    const { n, base, ext } = this.giro;
    const order: number[] = [];
    for (const step of [4, 2, 1]) for (let i = 0; i < n; i += step) if (!order.includes(i)) order.push(i);
    const primeros = Math.ceil(n / 4);
    const signal = this.cancel.signal;
    this.carga = (async () => {
      const type = ext.includes("avif") && (await soportaAvif()) ? "avif" : "webp";
      const bajar = async (i: number) => {
        const res = await fetch(asset(`${base}/${String(i).padStart(2, "0")}.${type}`), { signal });
        if (!res.ok) throw new Error(`cuadro ${i}: ${res.status}`);
        this.blobs[i] = await res.blob();
      };
      const tanda = async (list: number[]) => {
        const cola = [...list];
        await Promise.all(
          Array.from({ length: A_LA_VEZ }, async () => {
            for (let i = cola.shift(); i !== undefined; i = cola.shift()) await bajar(i);
          }),
        );
      };
      await tanda(order.slice(0, primeros));
      // Hasta que uno se abra de verdad se puede girar; si no, la prenda se voltea con sus fotos.
      cerrar(await abrir(this.blobs[0]!));
      void tanda(order.slice(primeros)).catch(() => {});
    })();
    this.carga.catch(() => {
      this.carga = null;
    });
    return this.carga;
  }

  /** El cuadro abierto más cercano a `i` (o null), y pide los que siguen en la dirección `dir`. */
  at(i: number, dir: 1 | -1): Cuadro | null {
    const { n } = this.giro;
    const wrap = (k: number) => ((k % n) + n) % n;
    for (let k = 0; k < 7; k++) this.pedir(wrap(i + k * dir));
    this.pedir(wrap(i - dir));
    let best: Cuadro | null = null;
    let far = Infinity;
    for (const [k, c] of this.abiertos) {
      const d = Math.min(wrap(k - i), wrap(i - k));
      if (d < far) {
        far = d;
        best = c;
      }
    }
    return best;
  }

  private pedir(pedido: number) {
    const { n } = this.giro;
    // Si ese cuadro todavía no baja, se abre el vecino más cercano que sí.
    let i = pedido;
    for (let k = 0; k <= 4 && !this.blobs[i]; k++) i = this.blobs[(pedido + k) % n] ? (pedido + k) % n : (pedido - k + n) % n;
    if (this.abiertos.has(i) || this.abriendo.has(i)) return;
    const blob = this.blobs[i];
    if (!blob) return;
    this.abriendo.add(i);
    abrir(blob)
      .then((c) => {
        if (this.cancel.signal.aborted) return cerrar(c);
        this.abiertos.set(i, c);
        // Los más viejos se sueltan (el Map guarda el orden en que se abrieron).
        while (this.abiertos.size > ABIERTOS) {
          const [k, old] = this.abiertos.entries().next().value!;
          this.abiertos.delete(k);
          cerrar(old);
        }
        this.onOpen?.(i);
      })
      .catch(() => {})
      .finally(() => this.abriendo.delete(i));
  }

  /** Suelta las imágenes abiertas; los archivos se quedan para volver a girar al instante. */
  rest() {
    this.abiertos.forEach(cerrar);
    this.abiertos.clear();
  }

  destroy() {
    this.cancel.abort();
    this.rest();
    this.onOpen = null;
  }
}
