import manifest from "@/data/giros.generated.json";

/**
 * Vueltas completas (360°) hechas de cuadros sueltos con transparencia. Las arma
 * `npm run giros` y viven en public/media/giros/<id>/.
 */
export interface GiroEntry {
  /** Cuadros de la vuelta. El 0 es el frente y el de en medio, la espalda. */
  n: number;
  w: number;
  h: number;
  /** Carpeta pública de los cuadros: <base>/00.avif … */
  base: string;
  ext: string[];
  /** Fotos nítidas del frente y la espalda, ya alineadas con los cuadros 0 y n/2. */
  fotos?: number[];
}

const entries = manifest as unknown as Record<string, GiroEntry>;

/** "hoodie-negro-frente" → "hoodie-negro". */
export const giroId = (cutout: string) => cutout.replace(/-(?:frente|espalda)$/, "");

export function getGiro(id: string | null | undefined): GiroEntry | null {
  return id ? (entries[id] ?? null) : null;
}
