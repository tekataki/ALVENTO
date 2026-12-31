import type { GiroEntry } from "@/lib/giros";
import { asset } from "@/lib/site";

/**
 * Banco de cuadros de una vuelta. Los archivos (chiquitos) se quedan comprimidos en memoria y
 * solo se abren los cercanos al ángulo actual: así un celular no carga 60 imágenes abiertas
 * por pieza. Si un cuadro todavía no llega, se pinta el más cercano que ya esté.
 */
const ABIERTOS = 16;
const ABRIR_A_LA_VEZ = 4;
const BAJAR_A_LA_VEZ = 6;

/** 1×1 con transparencia: si el navegador lo abre, puede leer los cuadros en AVIF. */
const AVIF =
  "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=";
let avif: Promise<boolean> | null = null;
export function soportaAvif(): Promise<boolean> {
  avif ??= new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.width === 2);
    img.onerror = () => resolve(false);
    img.src = AVIF;
  });
  return avif;
}

export type Cuadro = ImageBitmap | HTMLImageElement;

/** Abre una imagen fuera del hilo principal, donde se puede. */
export async function abrir(blob: Blob): Promise<Cuadro> {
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

export const cerrar = (c: Cuadro) => {
  if ("close" in c) c.close();
};

/**
 * Orden de descarga, en tres tandas. La primera basta para girar: los dos reposos (de ahí salen y
 * ahí terminan las vueltas) y uno de cada cuatro. Las otras dos rellenan los de en medio.
 */
export function tandas(n: number): number[][] {
  const vistos = new Set<number>();
  const nuevos = (lista: number[]) => lista.filter((i) => !vistos.has(i) && vistos.add(i));
  const cada = (paso: number) => Array.from({ length: Math.ceil(n / paso) }, (_, k) => k * paso);
  return [nuevos([0, n / 2, ...cada(4)]), nuevos(cada(2)), nuevos(cada(1))];
}

/**
 * Una sola fila de descargas para toda la página: primero lo que hace falta para que gire lo que
 * está al frente, luego lo de los demás. Van con prioridad baja: las fotos siempre pasan antes.
 */
interface Encargo {
  banco: Cuadros;
  i: number;
  tanda: number;
  listo: () => void;
  falla: (e: unknown) => void;
}
const fila: Encargo[] = [];
let bajando = 0;

function surtir() {
  const turno = (e: Encargo) => e.tanda * 2 + (e.banco.alFrente ? 0 : 1);
  while (bajando < BAJAR_A_LA_VEZ && fila.length) {
    let k = 0;
    for (let j = 1; j < fila.length; j++) if (turno(fila[j]!) < turno(fila[k]!)) k = j;
    const [e] = fila.splice(k, 1);
    bajando++;
    e!.banco
      .bajar(e!.i)
      .then(e!.listo, e!.falla)
      .finally(() => {
        bajando--;
        surtir();
      });
  }
}

export class Cuadros {
  private readonly blobs: Array<Blob | null>;
  private readonly orden: number[][];
  private readonly abiertos = new Map<number, Cuadro>();
  private readonly abriendo = new Set<number>();
  private readonly cancel = new AbortController();
  private carga: Promise<void> | null = null;
  private tipo: string | null = null;
  private probado = false;
  private dormido = false;
  /** Cuadro en el que va a terminar la vuelta: se abre antes que nada y no se suelta. */
  private meta: number | null = null;
  private centro = 0;
  private pedidos: number[] = [];
  /** Su turno en la fila: lo que está al frente se baja primero. */
  alFrente = true;
  /** Avisa que hay un cuadro nuevo por si conviene repintar. */
  onOpen: ((i: number) => void) | null = null;

  constructor(private readonly giro: GiroEntry) {
    this.blobs = Array.from({ length: giro.n }, () => null);
    this.orden = tandas(giro.n);
  }

  /** Cuánto falta para poder girar, de 0 a 1. */
  get avance(): number {
    const primera = this.orden[0]!;
    return primera.filter((i) => this.blobs[i]).length / primera.length;
  }

  /** Baja lo que falte. Se cumple cuando ya se puede girar; lo demás sigue llegando. */
  load(): Promise<void> {
    if (this.carga) return this.carga;
    const carga = (async () => {
      this.tipo ??= this.giro.ext.includes("avif") && (await soportaAvif()) ? "avif" : "webp";
      await this.encargar(0);
      // Hasta que uno se abra de verdad se puede girar; si no, la pieza se voltea con sus fotos.
      if (!this.probado) {
        cerrar(await abrir(this.blobs[0]!));
        this.probado = true;
      }
      void this.encargar(1).catch(() => {});
      void this.encargar(2).catch(() => {});
    })();
    this.carga = carga;
    carga.catch(() => {
      if (this.carga === carga) this.carga = null;
    });
    return carga;
  }

  private async encargar(tanda: number): Promise<void> {
    if (this.cancel.signal.aborted) throw new Error("La vuelta ya no está en la página");
    const faltan = this.orden[tanda]!.filter((i) => !this.blobs[i]);
    const todos = Promise.all(faltan.map((i) => new Promise<void>((listo, falla) => fila.push({ banco: this, i, tanda, listo, falla }))));
    surtir();
    await todos;
  }

  /** Lo llama la fila cuando le toca. */
  async bajar(i: number): Promise<void> {
    if (this.blobs[i]) return;
    const res = await fetch(asset(`${this.giro.base}/${String(i).padStart(2, "0")}.${this.tipo}`), { signal: this.cancel.signal, priority: "low" });
    if (!res.ok) throw new Error(`cuadro ${i}: ${res.status}`);
    this.blobs[i] = await res.blob();
  }

  /** Ya no está a la vista: sus descargas pendientes le dejan la red a lo que sí. `load` las retoma. */
  pausa() {
    for (let k = fila.length - 1; k >= 0; k--) if (fila[k]!.banco === this) fila.splice(k, 1)[0]!.falla(new Error("En pausa"));
    this.carga = null;
  }

  private distancia(a: number, b: number): number {
    const d = Math.abs(a - b) % this.giro.n;
    return Math.min(d, this.giro.n - d);
  }

  /** El cuadro ya bajado más cercano a `i`. */
  vecino(i: number): number | null {
    const { n } = this.giro;
    for (let k = 0; k <= n / 2; k++) for (const j of [(i + k) % n, (i - k + n) % n]) if (this.blobs[j]) return j;
    return null;
  }

  /** Aparta el cuadro donde va a parar, para que ya esté abierto cuando llegue. */
  fija(i: number | null) {
    this.meta = i;
  }

  /**
   * Lo que se puede pintar en `i`: el cuadro abierto más cercano. De paso pide abrir los que
   * siguen hacia `dir`. Con `justo` no acepta uno lejano: es para arrancar sin brinco.
   */
  at(i: number, dir: 1 | -1, justo = false): { i: number; cuadro: Cuadro } | null {
    const { n } = this.giro;
    const wrap = (k: number) => ((k % n) + n) % n;
    this.dormido = false;
    this.centro = i;
    this.pedidos = [i, ...(this.meta === null ? [] : [this.meta]), ...Array.from({ length: 6 }, (_, k) => wrap(i + (k + 1) * dir)), wrap(i - dir)];
    this.abrirPedidos();
    let mejor: { i: number; cuadro: Cuadro } | null = null;
    let lejos = Infinity;
    for (const [k, cuadro] of this.abiertos) {
      const d = this.distancia(k, i);
      if (d < lejos) {
        lejos = d;
        mejor = { i: k, cuadro };
      }
    }
    return justo && mejor && lejos > 1 && mejor.i !== this.vecino(i) ? null : mejor;
  }

  private abrirPedidos() {
    for (const pedido of this.pedidos) {
      if (this.abriendo.size >= ABRIR_A_LA_VEZ) return;
      // Si ese cuadro todavía no baja, se abre el vecino más cercano que sí.
      const i = this.vecino(pedido);
      if (i === null || this.abiertos.has(i) || this.abriendo.has(i)) continue;
      this.abriendo.add(i);
      abrir(this.blobs[i]!)
        .then(
          (c) => {
            if (this.dormido || this.cancel.signal.aborted) return cerrar(c);
            this.abiertos.set(i, c);
            this.soltarLejanos();
            this.onOpen?.(i);
          },
          () => {
            // Llegó dañado: se trata como si no hubiera bajado.
            this.blobs[i] = null;
          },
        )
        .finally(() => {
          this.abriendo.delete(i);
          if (!this.dormido && !this.cancel.signal.aborted) this.abrirPedidos();
        });
    }
  }

  private soltarLejanos() {
    while (this.abiertos.size > ABIERTOS) {
      let lejano = -1;
      let far = -1;
      for (const k of this.abiertos.keys()) {
        const d = k === this.meta ? -1 : this.distancia(k, this.centro);
        if (d > far) {
          far = d;
          lejano = k;
        }
      }
      cerrar(this.abiertos.get(lejano)!);
      this.abiertos.delete(lejano);
    }
  }

  /** Suelta las imágenes abiertas; los archivos se quedan para volver a girar al instante. */
  rest() {
    this.dormido = true;
    this.pedidos = [];
    this.meta = null;
    this.abiertos.forEach(cerrar);
    this.abiertos.clear();
  }

  destroy() {
    this.cancel.abort();
    this.pausa();
    this.rest();
    this.onOpen = null;
  }
}
