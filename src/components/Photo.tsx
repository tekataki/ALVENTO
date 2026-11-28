import type { CSSProperties } from "react";
import { asset } from "@/lib/site";
import { getMedia, objectPosition, srcSet } from "@/lib/media";

export interface PhotoProps {
  id: string;
  /** Atributo sizes del srcset. */
  sizes: string;
  className?: string;
  imgClassName?: string;
  /** Imagen principal del primer pliegue: carga inmediata y prioridad alta. */
  priority?: boolean;
  /** Sobrescribe el texto alternativo (""), por ejemplo en imágenes decorativas. */
  alt?: string;
  focal?: [number, number];
  style?: CSSProperties;
  /** Fuente alternativa para pantallas estrechas (dirección de arte). */
  mobile?: { id: string; media: string; sizes?: string };
  draggable?: boolean;
  "data-flip-id"?: string;
}

/**
 * <picture> con AVIF/WebP del pipeline propio, tamaños explícitos (sin saltos de
 * layout), punto focal y carga diferida bajo el primer pliegue.
 */
export function Photo({
  id,
  sizes,
  className,
  imgClassName,
  priority = false,
  alt,
  focal,
  style,
  mobile,
  draggable,
  ...rest
}: PhotoProps) {
  const entry = getMedia(id);
  if (!entry) return null;
  const mobileEntry = mobile ? getMedia(mobile.id) : null;

  return (
    <picture className={className} style={{ backgroundColor: entry.color, ...style }}>
      {mobileEntry && mobile ? (
        <>
          <source type="image/avif" media={mobile.media} srcSet={srcSet(mobileEntry.avif)} sizes={mobile.sizes ?? sizes} />
          <source type="image/webp" media={mobile.media} srcSet={srcSet(mobileEntry.webp)} sizes={mobile.sizes ?? sizes} />
        </>
      ) : null}
      <source type="image/avif" srcSet={srcSet(entry.avif)} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(entry.webp)} sizes={sizes} />
      {/* Derivados propios (scripts/build-images.mjs); sin optimizador de Next en hosting estático. */}
      <img
        className={imgClassName}
        src={asset(entry.jpg)}
        alt={alt ?? entry.alt}
        width={entry.width}
        height={entry.height}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        fetchPriority={priority ? "high" : "auto"}
        draggable={draggable}
        style={{ objectPosition: objectPosition(entry, focal) }}
        {...rest}
      />
    </picture>
  );
}
