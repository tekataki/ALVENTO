import manifest from "@/data/media.generated.json";
import { asset } from "@/lib/site";

export interface MediaEntry {
  id: string;
  kind: "campaign" | "product" | "look" | "detail";
  alt: string;
  width: number;
  height: number;
  focal: [number, number];
  color: string;
  avif: Array<[number, string]>;
  webp: Array<[number, string]>;
  jpg: string;
  og: string | null;
}

const entries = manifest as unknown as Record<string, MediaEntry>;

export function getMedia(id: string | null | undefined): MediaEntry | null {
  if (!id) return null;
  return entries[id] ?? null;
}

export function srcSet(list: Array<[number, string]>): string {
  return list.map(([w, src]) => `${asset(src)} ${w}w`).join(", ");
}

export function objectPosition(entry: MediaEntry, focal?: [number, number]): string {
  const [x, y] = focal ?? entry.focal;
  return `${x}% ${y}%`;
}

/** URL absoluta-relativa (con basePath) del mejor JPG para Open Graph. */
export function ogImage(id: string | null | undefined): string | null {
  const entry = getMedia(id);
  if (!entry) return null;
  return asset(entry.og ?? entry.jpg);
}
