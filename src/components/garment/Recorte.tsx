import { srcSet } from "@/lib/media";
import { getRecorte } from "@/lib/recortes";
import { asset } from "@/lib/site";

export interface RecorteProps {
  id: string;
  sizes: string;
  alt?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

/** <picture> de una prenda recortada (AVIF/WebP con transparencia, 1:1). */
export function Recorte({ id, sizes, alt = "", className, imgClassName, priority = false }: RecorteProps) {
  const entry = getRecorte(id);
  if (!entry) return null;
  const fallback = entry.webp[1] ?? entry.webp[0]!;
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={srcSet(entry.avif)} sizes={sizes} />
      <img
        className={imgClassName}
        src={asset(fallback[1])}
        srcSet={srcSet(entry.webp)}
        sizes={sizes}
        alt={alt}
        width={1000}
        height={1000}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        data-cutout=""
      />
    </picture>
  );
}
