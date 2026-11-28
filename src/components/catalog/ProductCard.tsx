"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Photo } from "@/components/Photo";
import { Price } from "@/components/product/Price";
import { useStore } from "@/components/store/StoreProvider";
import { PlusIcon } from "@/components/ui/icons";
import { availabilityLabel, colorAvailability } from "@/lib/catalog/queries";
import type { Product, ProductColor } from "@/lib/catalog/types";
import { productHref } from "@/lib/routes";
import styles from "./ProductCard.module.css";

interface Props {
  product: Product;
  color: ProductColor;
  priority?: boolean;
  sizes?: string;
}

export function ProductCard({ product, color, priority = false, sizes = "(max-width: 599px) 50vw, (max-width: 1099px) 33vw, 25vw" }: Props) {
  const { openQuickView, allowReference } = useStore();
  const mediaRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);
  const availability = colorAvailability(product, color.id);
  const href = productHref(product.slug, color.id);
  const images = color.images.slice(0, 3);
  const otherColors = product.colors.length - 1;

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => setSlide(Math.round(track.scrollLeft / Math.max(1, track.clientWidth)));
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <article className={styles.card} data-testid="product-card" data-availability={availability}>
      <div ref={mediaRef} className={styles.media}>
        <Link href={href} className={styles.imageLink} tabIndex={-1} aria-hidden="true">
          <div ref={trackRef} className={styles.track}>
            {images.map((id, i) => (
              <Photo
                key={id}
                id={id}
                sizes={sizes}
                priority={priority && i === 0}
                alt={i === 0 ? undefined : ""}
                className={styles.frame}
                imgClassName={styles.img}
                data-card-image={i === 0 ? "" : undefined}
              />
            ))}
          </div>
        </Link>
        {images.length > 1 ? (
          <div className={styles.dots} aria-hidden="true">
            {images.map((id, i) => (
              <span key={id} data-active={i === slide ? "" : undefined} />
            ))}
          </div>
        ) : null}
        {availability === "sold_out" || availability === "low" ? (
          <span className={`tag ${availability === "low" ? "tag--solid" : ""} ${styles.badge}`}>{availabilityLabel[availability]}</span>
        ) : null}
        <button
          type="button"
          className={styles.quick}
          aria-label={`Vista rápida: ${product.name}, ${color.name}`}
          aria-haspopup="dialog"
          data-testid="quick-view-btn"
          onClick={(e) => openQuickView({ productId: product.id, colorId: color.id, sourceImage: mediaRef.current?.querySelector<HTMLElement>("[data-card-image]") ?? null }, e.currentTarget)}
        >
          <PlusIcon />
          <span className={styles.quickLabel}>Vista rápida</span>
        </button>
      </div>
      <div className={styles.meta}>
        <h3 className={styles.name}>
          <Link href={href} className={styles.nameLink}>
            {product.name}
          </Link>
        </h3>
        <p className={styles.color}>
          {color.name}
          {otherColors > 0 ? <span className="muted"> · {product.colors.length} colores</span> : null}
        </p>
        <p className={styles.price}>
          <Price product={product} allowReference={allowReference} />
        </p>
        <p className={`status ${styles.status}`} data-state={availability}>
          {availabilityLabel[availability]}
        </p>
      </div>
    </article>
  );
}
