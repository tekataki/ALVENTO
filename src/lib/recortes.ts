import manifest from "@/data/recortes.generated.json";

export interface RecorteEntry {
  avif: Array<[number, string]>;
  webp: Array<[number, string]>;
}

const entries = manifest as unknown as Record<string, RecorteEntry>;

/**
 * Recortes de un color a partir de sus fotos: si existen "x-frente" y "x-espalda", la prenda
 * puede flotar y darse la vuelta. Así la base de datos no necesita guardar nada más.
 */
export function cutoutFor(images: string[]): { front: string; back: string } | undefined {
  for (const id of images) {
    const base = /^(.+)-(?:frente|espalda)$/.exec(id)?.[1];
    if (base && entries[`${base}-frente`] && entries[`${base}-espalda`]) return { front: `${base}-frente`, back: `${base}-espalda` };
  }
  return undefined;
}

/** Prenda recortada (lienzo cuadrado con transparencia) o null si no existe. */
export function getRecorte(id: string | null | undefined): RecorteEntry | null {
  return id ? (entries[id] ?? null) : null;
}
